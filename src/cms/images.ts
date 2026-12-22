// 图片按屏幕大小加载：第一次用到某张图时在后台缩出几种宽度，和原图放在同一个桶里，之后由浏览器挑合适的下载。
// 原图可能是几千像素宽的照片，手机上只显示几百像素。
import { getDb } from "emdash/runtime";
import { sql, type Kysely } from "kysely";
import { stepsVersion, widthsFor } from "./image-widths";
import { createStorage } from "./storage";
import { own } from "./tables";

/** 每个页面都带的缓存标签：媒体库里替换了文件，所有页面重新渲染 */
export const mediaTag = "media";

export interface Sizes {
    /** 缩好的宽度；还没缩过的记下来，等 make 处理 */
    widths: (storageKey: string) => number[];
    /** 这个文件被替换过几次 */
    version: (storageKey: string) => number;
    /** 裁成 1200×630 的分享图好了没有；还没有的记下来，等 make 处理 */
    card: (storageKey: string) => boolean;
    /** 把记下来的图排队缩小。有要缩的返回 true：过一会儿再渲染一次就能用上 */
    make: () => boolean;
}

export const listSizes = async () =>
    own(await getDb())
        .selectFrom("waao_image_sizes")
        .selectAll()
        .execute();

export async function loadSizes(): Promise<Sizes> {
    const rows = await listSizes();
    const known = new Map(rows.map(row => [row.storage_key, row]));
    const missing = new Set<string>();
    const cards = new Set<string>();
    return {
        widths: key => {
            const row = known.get(key);
            if (!row?.widths || row.steps < stepsVersion) missing.add(key);
            return row?.widths ?? [];
        },
        version: key => known.get(key)?.version ?? 0,
        card: key => {
            const made = known.get(key)?.card ?? false;
            if (!made) cards.add(key);
            return made;
        },
        make: () => {
            for (const key of missing) enqueue(key, () => prepare(key));
            for (const key of cards) enqueue(cardKey(key), () => prepareCard(key));
            return missing.size + cards.size > 0;
        }
    };
}

/** 媒体库里换了文件：地址不变、内容变了，缩过的要重做 */
export async function fileReplaced(mediaId: string) {
    const db = await getDb();
    await sql`
        insert into waao_image_sizes (storage_key, version)
        select storage_key, 1 from media where id = ${mediaId}
        on conflict (storage_key) do update set widths = null, card = false, version = waao_image_sizes.version + 1
    `.execute(db);
}

// 一次只缩一张：服务器上还跑着别的产品，访客也不等它
const waiting = new Set<string>();
let queue = Promise.resolve();
function enqueue(name: string, work: () => Promise<unknown>) {
    if (waiting.has(name)) return;
    waiting.add(name);
    queue = queue
        .then(work)
        .then(
            () => {},
            error => console.error(`[图片] ${name} 这次没做成：`, error)
        )
        .finally(() => waiting.delete(name));
}

let storage: ReturnType<typeof createStorage> | undefined;

async function prepare(key: string) {
    const shared = await getDb();
    const media = await (
        shared as unknown as Kysely<{ media: { storage_key: string; mime_type: string; width: number } }>
    )
        .selectFrom("media")
        .select(["mime_type", "width"])
        .where("storage_key", "=", key)
        .executeTakeFirst();
    const before = await own(shared)
        .selectFrom("waao_image_sizes")
        .select("widths")
        .where("storage_key", "=", key)
        .executeTakeFirst();
    const widths = widthsFor(media?.width ?? 0, media?.mime_type ?? "");
    const missing = widths.filter(width => !before?.widths?.includes(width));
    // 认不出的文件照样记下来，不然每次渲染都会再试
    const done = !missing.length || (await resize(key, missing)) ? widths : [];
    await own(shared)
        .insertInto("waao_image_sizes")
        .values({ storage_key: key, widths: done, steps: stepsVersion })
        .onConflict(conflict => conflict.column("storage_key").doUpdateSet({ widths: done, steps: stepsVersion }))
        .execute();
}

async function resize(key: string, widths: number[]): Promise<boolean> {
    const convert = await open(key);
    for (const width of widths)
        if (!(await convert({ width, format: "webp", quality: 82 }, `${key}.w${width}.webp`))) return false;
    return true;
}

// 分享到微信、领英等处显示的图。名字也以 .w 开头，删原图时一起删；用 JPEG，有的应用不认 WebP
export const cardSize = { width: 1200, height: 630 };
export const cardKey = (key: string) => `${key}.w${cardSize.width}x${cardSize.height}.jpg`;

async function prepareCard(key: string) {
    const convert = await open(key);
    if (!(await convert({ ...cardSize, fit: "cover", format: "jpeg", quality: 82 }, cardKey(key)))) return;
    await own(await getDb())
        .insertInto("waao_image_sizes")
        .values({ storage_key: key, widths: null, card: true })
        .onConflict(conflict => conflict.column("storage_key").doUpdateSet({ card: true }))
        .execute();
}

/** 取来原图，返回一个转换并存回去的函数；认不出的文件返回 false */
async function open(key: string) {
    storage ??= createStorage();
    const target = storage;
    const { getConfiguredImageService, imageConfig } = await import("astro:assets");
    const service = await getConfiguredImageService();
    const { body } = await target.download(key);
    const original = new Uint8Array(await new Response(body).arrayBuffer());
    return async (options: Record<string, unknown> & { format: "webp" | "jpeg" }, name: string) => {
        if (!("transform" in service)) return false;
        const { data, format } = await service.transform(
            original,
            { src: key, ...options },
            imageConfig as never,
            console as never
        );
        if (format !== options.format) return false;
        await target.upload({ key: name, body: new Uint8Array(data), contentType: `image/${format}` });
        return true;
    };
}
