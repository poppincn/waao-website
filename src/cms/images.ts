// 图片按屏幕大小加载：第一次用到某张图时在后台缩出几种宽度，和原图放在同一个桶里，之后由浏览器挑合适的下载。
// 原图可能是几千像素宽的照片，手机上只显示几百像素。
import { getDb } from "emdash/runtime";
import { sql, type Kysely } from "kysely";
import { widthsFor } from "./image-widths";
import { createStorage } from "./storage";
import { own } from "./tables";

/** 每个页面都带的缓存标签：媒体库里替换了文件，所有页面重新渲染 */
export const mediaTag = "media";

export interface Sizes {
    /** 缩好的宽度；还没缩过的记下来，等 make 处理 */
    widths: (storageKey: string) => number[];
    /** 这个文件被替换过几次 */
    version: (storageKey: string) => number;
    /** 把记下来的图排队缩小。有要缩的返回 true：过一会儿再渲染一次就能用上 */
    make: () => boolean;
}

export async function loadSizes(): Promise<Sizes> {
    const rows = await own(await getDb())
        .selectFrom("waao_image_sizes")
        .selectAll()
        .execute();
    const known = new Map(rows.map(row => [row.storage_key, row]));
    const missing = new Set<string>();
    return {
        widths: key => {
            const widths = known.get(key)?.widths;
            if (!widths) missing.add(key);
            return widths ?? [];
        },
        version: key => known.get(key)?.version ?? 0,
        make: () => {
            for (const key of missing) if (!waiting.has(key)) enqueue(key);
            return missing.size > 0;
        }
    };
}

/** 媒体库里换了文件：地址不变、内容变了，缩过的要重做 */
export async function fileReplaced(mediaId: string) {
    const db = await getDb();
    await sql`
        insert into waao_image_sizes (storage_key, version)
        select storage_key, 1 from media where id = ${mediaId}
        on conflict (storage_key) do update set widths = null, version = waao_image_sizes.version + 1
    `.execute(db);
}

// 一次只缩一张：服务器上还跑着别的产品，访客也不等它
const waiting = new Set<string>();
let queue = Promise.resolve();
function enqueue(key: string) {
    waiting.add(key);
    queue = queue
        .then(() => prepare(key))
        .catch(error => console.error(`[图片] ${key} 这次没缩成：`, error))
        .finally(() => waiting.delete(key));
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
    const widths = widthsFor(media?.width ?? 0, media?.mime_type ?? "");
    const done = widths.length ? await resize(key, widths) : [];
    await own(shared)
        .insertInto("waao_image_sizes")
        .values({ storage_key: key, widths: done })
        .onConflict(conflict => conflict.column("storage_key").doUpdateSet({ widths: done }))
        .execute();
}

async function resize(key: string, widths: number[]): Promise<number[]> {
    storage ??= createStorage();
    const { getConfiguredImageService, imageConfig } = await import("astro:assets");
    const service = await getConfiguredImageService();
    if (!("transform" in service)) return [];
    const { body } = await storage.download(key);
    const original = new Uint8Array(await new Response(body).arrayBuffer());
    for (const width of widths) {
        const options = { src: key, width, format: "webp", quality: 82 };
        const { data, format } = await service.transform(original, options, imageConfig as never, console as never);
        // 认不出的文件会原样返回。照样记下来，不然每次渲染都会再试
        if (format !== "webp") return [];
        await storage.upload({ key: `${key}.w${width}.webp`, body: new Uint8Array(data), contentType: "image/webp" });
    }
    return widths;
}
