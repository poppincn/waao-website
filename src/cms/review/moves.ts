// 改了已经上线的地址之后，旧地址自动跳转到新地址。
// EmDash 自带的跳转不认语言：另一种语言还在用旧地址时它就不建，建的时候也不带 /en 这样的前缀，所以这里自己来
import { getDb } from "emdash/runtime";
import type { Kysely } from "kysely";
import { defaultLocale, type Locale } from "../../i18n/locales";
import { articlePath, homeSlug, pagePath } from "../content";

const pathOf = { pages: pagePath, posts: articlePath };

interface Tables {
    ec_pages: { id: string; slug: string | null; status: string; locale: string };
    ec_posts: Tables["ec_pages"];
    _emdash_redirects: {
        id: string;
        source: string;
        destination: string;
        type: number;
        auto: number;
        enabled: number;
        group_name: string | null;
    };
}

const table = (collection: string) =>
    collection === "pages" ? "ec_pages" : collection === "posts" ? "ec_posts" : undefined;

const connect = async () => (await getDb()) as unknown as Kysely<Tables>;

export interface Live {
    slug: string;
    locale: Locale;
    published: boolean;
}

/** 这篇内容现在的地址（不算还没上线的改动） */
export async function liveOf(collection: string, id: string): Promise<Live | undefined> {
    const from = table(collection);
    if (!from) return;
    const db = await connect();
    const row = await db.selectFrom(from).select(["slug", "locale", "status"]).where("id", "=", id).executeTakeFirst();
    return row && { slug: row.slug ?? "", locale: row.locale as Locale, published: row.status === "published" };
}

/** 首页是固定的一页：地址改了、下线了或者删掉，整个网站就打不开 */
export const isHome = (collection: string, live: Live | undefined) => collection === "pages" && live?.slug === homeSlug;

/** 上线之后调用。before 是上线之前的地址，第一次上线的没有 */
export async function redirectOld(collection: "pages" | "posts", locale: Locale, slug: string, before?: string) {
    const db = await connect();
    const toPath = pathOf[collection];
    const to = toPath(locale, slug);
    await db.transaction().execute(async trx => {
        // 这个地址上现在有内容了，以前从这里跳走的自动跳转要去掉，否则页面打不开
        await trx.deleteFrom("_emdash_redirects").where("source", "=", to).where("auto", "=", 1).execute();
        if (!before || before === slug) return;
        const from = toPath(locale, before);
        // EmDash 按没有语言前缀的地址建的那一条
        const [wrongFrom, wrongTo] = [before, slug].map(item => toPath(defaultLocale, item));
        if (wrongFrom !== from)
            await trx
                .deleteFrom("_emdash_redirects")
                .where("source", "=", wrongFrom!)
                .where("destination", "=", wrongTo!)
                .where("auto", "=", 1)
                .execute();
        await trx
            .updateTable("_emdash_redirects")
            .set({ destination: to })
            .where("destination", "=", from)
            .where("source", "!=", to)
            .execute();
        const taken = await trx
            .selectFrom("_emdash_redirects")
            .select("id")
            .where("source", "=", from)
            .executeTakeFirst();
        if (!taken)
            await trx
                .insertInto("_emdash_redirects")
                .values({
                    id: crypto.randomUUID(),
                    source: from,
                    destination: to,
                    type: 301,
                    auto: 1,
                    enabled: 1,
                    group_name: "Auto: slug change"
                })
                .execute();
    });
}
