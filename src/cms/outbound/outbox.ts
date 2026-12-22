// 网站主动往外发的两件事：有稿件等待审核时发到企业微信群，内容上线后告诉搜索引擎。
// 都交给 EmDash 的定时任务去发：不耽误提交和发布，没发成功会隔几分钟再试，中途重启也不会丢
import type { PluginContext } from "emdash";
import { getDb } from "emdash/runtime";
import type { Kysely } from "kysely";
import { defaultLocale, locales, type Locale } from "../../i18n/locales";
import { production, siteUrl } from "../../lib/site-env";
import { articlePath, articlesPath, pagePath } from "../paths";
import { storeOf } from "../review/hooks";
import {
    baiduAccessOf,
    engines,
    siteHost,
    tellBaidu,
    tellIndexNow,
    untold,
    type Address,
    type BaiduAccess,
    type Engine,
    type Told
} from "./search-engines";
import { Refusal, type Reason } from "./refusal";
import { keyOf, reviewCard, send, toMessage, type Card } from "./wecom";

type Context = Pick<PluginContext, "cron" | "kv" | "settings" | "storage">;

/** 最近一次发送的结果，显示在后台里 */
export interface Delivery {
    at: string;
    count: number;
    // 名额用完，留到明天的
    left: number;
    refusal: { reason: Reason; detail: string } | null;
}

const described = ({ reason, detail }: Refusal) => ({ reason, detail });

const lastOf = (ctx: Context, name: string) => ctx.kv.get<Delivery>(`outbox:last:${name}`);
const keep = (ctx: Context, name: string, result: Partial<Delivery>) =>
    ctx.kv.set(`outbox:last:${name}`, {
        at: new Date().toISOString(),
        count: 0,
        left: 0,
        refusal: null,
        ...result
    } satisfies Delivery);

/** 加密存着的设置。换过加密密钥就读不出来了，当作没有设置，管理员重新填一次 */
async function secret(ctx: Context, name: "wecomKey" | "baiduToken"): Promise<string | null> {
    try {
        return (await ctx.settings.get<string>(name)) || null;
    } catch (error) {
        console.error(`设置 ${name} 读不出来：`, error);
        return null;
    }
}

async function saveSecret(ctx: Context, name: "wecomKey" | "baiduToken", value: string | null) {
    if (!value) return void (await ctx.settings.delete(name));
    if (!process.env.EMDASH_ENCRYPTION_KEY) throw new Refusal("no-key");
    await ctx.settings.set(name, value);
}

/** 约好一次发送。约不上只写日志，不影响正在做的提交或发布 */
const schedule = async (ctx: Context, name: string, at: number, data: Record<string, unknown>) =>
    ctx.cron
        ?.schedule(name, { schedule: new Date(at).toISOString(), data })
        .catch((error: unknown) => console.error(`${name} 没有约上：`, error));

/* ---- 企业微信 ---- */

const source = production ? "哇奥文化官网" : "哇奥文化官网（开发站）";
const reviewPage = `${siteUrl}/_emdash/admin/plugins/review/submissions`;

export const wecomStatus = async (ctx: Context) => ({
    ready: (await secret(ctx, "wecomKey")) !== null,
    last: await lastOf(ctx, "wecom")
});

async function sendTest(ctx: Context, key: string) {
    const card: Card = {
        title: "通知已接通",
        from: "这是一条测试消息",
        note: "以后有改动等待审核时，会发到这个群。",
        rows: [],
        url: reviewPage
    };
    await send(key, toMessage(card, source));
    await keep(ctx, "wecom", { count: 1 });
}

/** 用已经保存的地址发一张测试卡片 */
export async function testWecom(ctx: Context) {
    const key = await secret(ctx, "wecomKey");
    if (!key) throw new Refusal("wecom-format");
    await sendTest(ctx, key);
}

/** 管理员粘贴的地址，发得出去才保存。null 是停用 */
export async function saveWecom(ctx: Context, address: string | null) {
    const key = address && keyOf(address);
    if (address && !key) throw new Refusal("wecom-format");
    if (key) await sendTest(ctx, key);
    await saveSecret(ctx, "wecomKey", key);
}

/** 提交审核之后调用。ids 是同一次提交的几篇 */
export async function askForReview(ctx: Context, ids: string[]) {
    if (!(await secret(ctx, "wecomKey"))) return;
    await schedule(ctx, `wecom-${ids[0]}`, Date.now(), { submissions: ids });
}

async function sendReview(ctx: Context, ids: string[]) {
    const [key, found] = await Promise.all([secret(ctx, "wecomKey"), storeOf(ctx).getMany(ids)]);
    // 等着发的时候可能已经处理完或撤回了
    const rows = ids.flatMap(id => found.get(id) ?? []).filter(({ status }) => status === "pending");
    if (!key || !rows.length) return;
    try {
        await send(key, toMessage(reviewCard(rows, `${reviewPage}?batch=${rows[0]!.batch}`), source));
    } catch (error) {
        if (error instanceof Refusal) await keep(ctx, "wecom", { refusal: described(error) });
        throw error;
    }
    await keep(ctx, "wecom", { count: rows.length });
}

/* ---- 搜索引擎 ---- */

interface Tables {
    ec_pages: {
        id: string;
        slug: string | null;
        locale: Locale;
        status: string;
        deleted_at: string | null;
        live_revision_id: string | null;
    };
    ec_posts: Tables["ec_pages"];
    _emdash_seo: { collection: string; content_id: string; seo_no_index: number };
}

/** 网站上能打开、也允许收录的地址。没有文章的文章列表不算 */
async function addresses(): Promise<Address[]> {
    const db = (await getDb()) as unknown as Kysely<Tables>;
    const read = (collection: "pages" | "posts") =>
        db
            .selectFrom(`ec_${collection}`)
            .select(["slug", "locale", "live_revision_id as version"])
            .where("status", "=", "published")
            .where("deleted_at", "is", null)
            .where("id", "not in", hidden =>
                hidden
                    .selectFrom("_emdash_seo")
                    .select("content_id")
                    .where("collection", "=", collection)
                    .where("seo_no_index", "=", 1)
            )
            .orderBy("slug")
            .execute();
    const [pages, posts] = await Promise.all([read("pages"), read("posts")]);
    const lists = locales.flatMap(locale => {
        const versions = posts.flatMap(post => (post.locale === locale ? [post.version ?? ""] : []));
        // 发布、下线任何一篇，列表都会变
        return versions.length
            ? [{ path: articlesPath(locale), locale, version: `${versions.length}:${versions.sort().at(-1)}` }]
            : [];
    });
    const all = [
        ...pages.map(({ slug, locale, version }) => ({ path: pagePath(locale, slug ?? ""), locale, version })),
        ...lists,
        ...posts.map(({ slug, locale, version }) => ({ path: articlePath(locale, slug ?? ""), locale, version }))
    ].map(item => ({ ...item, version: item.version ?? "" }));
    // 名额不够时先推简体中文的
    return all.sort((a, b) => Number(b.locale === defaultLocale) - Number(a.locale === defaultLocale));
}

const toldOf = async (ctx: Context, engine: Engine) => (await ctx.kv.get<Told>(`outbox:told:${engine}`)) ?? {};

async function baiduAccess(ctx: Context): Promise<BaiduAccess | null> {
    const [site, token] = await Promise.all([ctx.settings.get<string>("baiduSite"), secret(ctx, "baiduToken")]);
    return site && token ? { site, token } : null;
}

export async function pushStatus(ctx: Context) {
    const [current, baidu] = await Promise.all([addresses(), baiduAccess(ctx)]);
    const states = await Promise.all(
        engines.map(async engine => ({
            engine,
            ready: engine === "indexnow" || baidu !== null,
            last: await lastOf(ctx, engine),
            waiting: untold(engine, current, await toldOf(ctx, engine)).length
        }))
    );
    return { production, engines: states };
}

const minute = 60_000;
const later = (ctx: Context, engine: Engine, at: number) =>
    schedule(ctx, `${engine}-${Math.floor(at / minute)}`, at, { engine });

/** 内容上线、下线或删除之后调用。攒到下一个整分钟一起推，一次通过几篇时只推一次 */
export async function contentChanged(ctx: Context) {
    // 开发站不让收录
    if (!production) return;
    const at = (Math.floor(Date.now() / minute) + 1) * minute;
    await Promise.all(engines.map(engine => later(ctx, engine, at)));
}

// 百度的名额按北京时间的一天算，过了零点再推剩下的
const nextDay = () => {
    const [day, offset] = [24 * 60 * minute, 8 * 60 * minute];
    return (Math.floor((Date.now() + offset) / day) + 1) * day - offset + 30 * minute;
};

/** 没成功时抛出原因，定时任务会再试 */
export async function push(ctx: Context, engine: Engine) {
    const access = engine === "baidu" ? await baiduAccess(ctx) : null;
    if (!production || (engine === "baidu" && !access)) return;
    const [current, told] = await Promise.all([addresses(), toldOf(ctx, engine)]);
    const paths = untold(engine, current, told);
    if (!paths.length) return;
    const accepted: string[] = [];
    let refusal: Refusal | null = null;
    try {
        for await (const batch of access ? tellBaidu(access, siteUrl, paths) : tellIndexNow(siteUrl, paths))
            accepted.push(...batch);
    } catch (error) {
        if (!(error instanceof Refusal)) throw error;
        refusal = error;
    }
    const versions = new Map(current.map(({ path, version }) => [path, version]));
    for (const path of accepted) {
        const version = versions.get(path);
        if (version === undefined) delete told[path];
        else told[path] = version;
    }
    if (accepted.length) await ctx.kv.set(`outbox:told:${engine}`, told);
    const left = refusal ? 0 : paths.length - accepted.length;
    await keep(ctx, engine, { count: accepted.length, left, refusal: refusal && described(refusal) });
    if (refusal) throw refusal;
    if (left) await later(ctx, engine, nextDay());
}

// 地址本身不对的几种，存下来也推不成
const wrongAddress: ReadonlySet<Reason> = new Set(["baidu-site", "baidu-token", "other-site"]);

/** 管理员粘贴的接口调用地址，保存后马上推送一次，百度不认就换回原来的。null 是停用 */
export async function saveBaidu(ctx: Context, address: string | null) {
    if (!address) return saveSecret(ctx, "baiduToken", null);
    const access = baiduAccessOf(address);
    if (!access) throw new Refusal("baidu-format");
    if (siteHost(access.site) !== siteHost(siteUrl)) throw new Refusal("other-site", siteHost(access.site));
    const before = await secret(ctx, "baiduToken");
    await saveSecret(ctx, "baiduToken", access.token);
    await ctx.settings.set("baiduSite", access.site);
    try {
        await push(ctx, "baidu");
    } catch (error) {
        if (!(error instanceof Refusal)) throw error;
        if (!wrongAddress.has(error.reason)) return;
        await saveSecret(ctx, "baiduToken", before);
        throw error;
    }
}

/** 到时间了，由 EmDash 的定时任务调用 */
export async function deliver({ data }: { data?: Record<string, unknown> }, ctx: Context): Promise<void> {
    if (Array.isArray(data?.submissions)) await sendReview(ctx, data.submissions as string[]);
    const engine = engines.find(name => name === data?.engine);
    if (engine) await push(ctx, engine);
}
