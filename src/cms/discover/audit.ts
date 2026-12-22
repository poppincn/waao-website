// 「搜索与 AI」页的检查：把线上的全部内容一起看，单看一页发现不了重复、坏链接和没跟上的译文
import { getMenu } from "emdash";
import { getDb } from "emdash/runtime";
import type { Kysely } from "kysely";
import { locales, type Locale } from "../../i18n/locales";
import { siteUrl } from "../../lib/site-env";
import { groupTranslations, loadAll, type Listed } from "../content";
import { articlesPath, homeSlug, pagePath } from "../paths";
import { check, missingLocales, type Issue } from "./checks";
import { brokenLinks, linksOf, type Known } from "./links";
import { outdatedTranslations } from "./outdated";

export interface CheckedEntry {
    collection: "pages" | "posts";
    id: string;
    locale: Locale;
    title: string;
    path: string;
    issues: Issue[];
}

type Redirects = Kysely<{ _emdash_redirects: { source: string; destination: string; enabled: number } }>;

async function loadKnown(items: Listed[]): Promise<Known> {
    const rows = await ((await getDb()) as unknown as Redirects)
        .selectFrom("_emdash_redirects")
        .select(["source", "destination"])
        .where("enabled", "=", 1)
        .execute();
    return {
        paths: new Set([...items.map(({ path }) => path), ...locales.map(articlesPath)]),
        redirects: new Map(rows.map(({ source, destination }) => [source, destination])),
        site: siteUrl
    };
}

const linkIssues = (links: string[], known: Known): Issue[] => {
    const { broken, moved } = brokenLinks(links, known);
    return [
        ...(broken.length ? [{ kind: "links-broken" as const, links: broken }] : []),
        ...(moved.length ? [{ kind: "links-moved" as const, links: moved }] : [])
    ];
};

/** 同一种语言里，标题或描述和别的页面一字不差 */
function duplicates(item: Listed, items: Listed[]): Issue[] {
    const others = items.filter(other => other.locale === item.locale && other.id !== item.id && !other.head.noindex);
    return (["title", "description"] as const).flatMap(key => {
        const text = item.head[key].trim();
        const same = others.filter(({ head }) => text && head[key].trim() === text);
        return same.length ? [{ kind: `${key}-duplicate` as const, titles: same.map(({ title }) => title) }] : [];
    });
}

/** 逐页检查已经上线的内容。同一内容的几种语言放在一组，缺的语言记在这一组第一条上；没有问题的只报个数 */
export async function audit(emdash: App.Locals["emdash"]): Promise<{ groups: CheckedEntry[][]; clean: number }> {
    const items = await loadAll(emdash);
    const [known, outdated, menus] = await Promise.all([
        loadKnown(items),
        outdatedTranslations(),
        Promise.all(locales.map(async locale => [locale, await getMenu("primary", { locale })] as const))
    ]);
    const nav = new Map(menus.map(([locale, menu]) => [locale, (menu?.items ?? []).map(({ url }) => url)]));
    const all = groupTranslations(items).map(group => {
        const missing = missingLocales(group.map(({ locale }) => locale));
        return group.map((item, index): CheckedEntry => {
            const { collection, id, locale, title, path, head, blocks, content } = item;
            // 导航每一页都有，记在这种语言的首页上
            const menu = path === pagePath(locale, homeSlug) ? (nav.get(locale) ?? []) : [];
            return {
                collection,
                id,
                locale,
                title,
                path,
                issues: [
                    ...linkIssues([...new Set([...linksOf(blocks, content), ...menu])], known),
                    ...check({
                        title: head.title,
                        description: head.description,
                        noindex: head.noindex,
                        blocks,
                        content
                    }),
                    ...(head.noindex ? [] : duplicates(item, items)),
                    ...(outdated.has(id) ? [{ kind: "outdated" as const }] : []),
                    ...(index === 0 && missing.length ? [{ kind: "untranslated" as const, locales: missing }] : [])
                ]
            };
        });
    });
    const groups = all.filter(entries => entries.some(({ issues }) => issues.length));
    return { groups, clean: all.length - groups.length };
}
