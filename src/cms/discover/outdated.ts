// 简体中文改过文字之后，哪些译文还没跟着改。
// 拿译文最后一次上线时的简体中文，和现在线上的比：只换了图、调了顺序以外的设置，不算
import { getDb } from "emdash/runtime";
import { sql } from "kysely";
import { defaultLocale } from "../../i18n/locales";

// 这些是内部用的标记、网址和文件信息，不是要翻译的文字
const internal = /^(_.*|href|url|src|style|listItem|slug|seo|meta|provider|filename|mimeType|id)$/;

/** 一份内容里要翻译的文字 */
export function wording(value: unknown): string[] {
    if (typeof value === "string") return value.trim() && !/^(https?:)?\//.test(value) ? [value.trim()] : [];
    if (Array.isArray(value)) return value.flatMap(wording);
    if (!value || typeof value !== "object") return [];
    return Object.entries(value)
        .filter(([key]) => !internal.test(key))
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .flatMap(([, item]) => wording(item));
}

export const sameWording = (a: string, b: string) =>
    JSON.stringify(wording(JSON.parse(a))) === JSON.stringify(wording(JSON.parse(b)));

/** 没跟上的译文的 id */
export async function outdatedTranslations(): Promise<Set<string>> {
    const db = await getDb();
    const lists = await Promise.all(
        ["pages", "posts"].map(async collection => {
            const table = sql.table(`ec_${collection}`);
            // 版本号按时间递增，比大小就是比先后
            const { rows } = await sql<{ id: string; now: string; then: string }>`
                select translation.id, live.data as now, seen.data as then
                from ${table} translation
                join ${table} source
                    on source.translation_group = translation.translation_group and source.locale = ${defaultLocale}
                join revisions live on live.id = source.live_revision_id
                cross join lateral (
                    select data from revisions
                    where collection = ${collection} and entry_id = source.id and id <= translation.live_revision_id
                    order by id desc limit 1
                ) seen
                where translation.locale <> ${defaultLocale}
                    and translation.status = 'published' and translation.deleted_at is null
                    and source.status = 'published' and source.deleted_at is null
                    and live.id > translation.live_revision_id
            `.execute(db);
            return rows.filter(({ now, then }) => !sameWording(now, then)).map(({ id }) => id);
        })
    );
    return new Set(lists.flat());
}
