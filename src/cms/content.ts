// 服务端从后台取内容，换成页面组件要的形状。页面文件（src/pages）只调用这里。
import {
    getEmDashCollection,
    getEmDashEntry,
    getMenuWithCacheHint,
    getSeoMeta,
    getTaxonomyTermsWithCacheHint,
    getTranslations,
    type CacheHint,
    type PortableTextBlock
} from "emdash";
import QRCode from "qrcode";
import { defaultLocale, localeInfo, localePath, locales, type Locale } from "../i18n/locales";
import { messages } from "../i18n";
import type { Site } from "../lib/site-context";
import { blocks as blockTypes, type BlockName, type PageBlock } from "./blocks";
import { decode, toPicture, type Context, type Picture } from "./fields";

export const homeSlug = "home";

type Row = Record<string, unknown>;
const rowOf = (entry: { data: object }) => entry.data as Row;
const asText = (value: unknown) => (typeof value === "string" ? value : "");

export interface Head {
    title: string;
    description: string;
    image: string | null;
    noindex: boolean;
}

interface Emdash {
    getPublicMediaUrl?: (storageKey: string) => string;
}

const mediaContext = (emdash: Emdash | undefined): Context => ({
    mediaUrl: key => emdash?.getPublicMediaUrl?.(key) ?? `/_emdash/api/media/file/${key}`
});

/** 后台存的区块换成页面数据，并按顺序编号 */
export function toPageBlocks(value: unknown, context: Context): PageBlock[] {
    let next = 1;
    return (Array.isArray(value) ? (value as Record<string, unknown>[]) : []).flatMap(row => {
        const type = row._type as BlockName;
        const definition = blockTypes[type];
        if (!definition) return [];
        const number = next;
        next += definition.numbers;
        return [{ key: String(row._key), type, number, data: decode(definition.shape, row, context) } as PageBlock];
    });
}

/** 合并几次查询的缓存标签：其中任何一项内容更新，页面缓存都会失效 */
export function mergeHints(...hints: (CacheHint | undefined)[]): CacheHint {
    const dates = hints.flatMap(hint => hint?.lastModified ?? []);
    return {
        tags: [...new Set(hints.flatMap(hint => hint?.tags ?? []))],
        ...(dates.length ? { lastModified: new Date(Math.max(...dates.map(Number))) } : {})
    };
}

// 地址里的前缀：/ 是简体中文，/en/ 等是其余语言。认不出的第一段当成页面自己的地址
export function splitPath(path: string | undefined): { locale: Locale; slug: string } {
    const parts = (path ?? "").split("/").filter(Boolean);
    const locale = locales.find(item => item !== defaultLocale && item === parts[0]);
    return { locale: locale ?? defaultLocale, slug: parts.slice(locale ? 1 : 0).join("/") };
}

export const pagePath = (locale: Locale, slug: string) =>
    slug === homeSlug ? localePath(locale) : `${localePath(locale)}${slug}`;
export const articlesPath = (locale: Locale) => `${localePath(locale)}articles`;
export const articlePath = (locale: Locale, slug: string) => `${articlesPath(locale)}/${slug}`;

async function translatedPaths(
    collection: "pages" | "posts",
    id: string,
    toPath: (locale: Locale, slug: string) => string
): Promise<Partial<Record<Locale, string>>> {
    const { translations } = await getTranslations(collection, id);
    return Object.fromEntries(
        translations.flatMap(({ locale, slug, status }) =>
            slug && status === "published" && locales.includes(locale as Locale)
                ? [[locale, toPath(locale as Locale, slug)]]
                : []
        )
    );
}

// 后台的 SEO 面板没填时，标题用内容自己的，描述用传进来的那一栏
function head(row: Row, title: string, description: unknown): Head {
    const seo = getSeoMeta({ data: row }, { defaultTitle: title });
    return {
        title: seo.title,
        description: seo.description ?? asText(description),
        image: seo.ogImage,
        noindex: seo.robots?.includes("noindex") ?? false
    };
}

// 首页的标题就是站名，其余页面在后面带上站名
const withSiteName = (locale: Locale, title: string) => `${title} - ${messages[locale].meta.siteName}`;

async function home(locale: Locale, context: Context) {
    const { entry, cacheHint } = await getEmDashEntry("pages", homeSlug, { locale });
    return { entry, cacheHint, blocks: toPageBlocks(entry && rowOf(entry).blocks, context) };
}

interface CurrentPage {
    path: string;
    // 这一页在各语言里的地址
    paths: Partial<Record<Locale, string>>;
    blocks?: PageBlock[];
}

/** 导航与企业微信：每一页都要 */
export async function loadSite(
    locale: Locale,
    emdash: Emdash | undefined,
    { path, paths, blocks = [] }: CurrentPage
): Promise<{ site: Site; cacheHint: CacheHint }> {
    const [menu, front] = await Promise.all([
        getMenuWithCacheHint("primary", { locale }),
        home(locale, mediaContext(emdash))
    ]);
    const wecom = front.blocks.find(block => block.type === "contact")?.data.wecom ?? "";
    // 后台里的导航写完整地址（/en/#works）；指向当前页的只留锚点，点击才是平滑滚动而不是重新打开页面
    const toHref = (url: string) => (url.startsWith(`${path}#`) ? url.slice(path.length) : url);
    return {
        site: {
            nav: (menu.data?.items ?? []).map(({ label, url }) => ({ label, href: toHref(url) })),
            contact: blocks.some(block => block.type === "contact") ? "#contact" : `${localePath(locale)}#contact`,
            paths: Object.fromEntries(locales.map(item => [item, paths[item] ?? localePath(item)])),
            wecom,
            wecomQr: wecom
                ? await QRCode.toString(wecom, {
                      type: "svg",
                      margin: 0,
                      errorCorrectionLevel: "M",
                      color: { dark: "#0d0b10", light: "#0000" }
                  })
                : ""
        },
        cacheHint: mergeHints(menu.cacheHint, front.cacheHint)
    };
}

export async function loadPage(locale: Locale, slug: string, emdash: Emdash | undefined) {
    const { entry, cacheHint } = await getEmDashEntry("pages", slug, { locale });
    const row = entry && rowOf(entry);
    // 没有这种语言的版本时后台会退回简体中文，这里当作没有
    if (row?.locale !== locale) return null;
    return {
        head: head(
            row,
            slug === homeSlug ? asText(row.title) : withSiteName(locale, asText(row.title)),
            row.description
        ),
        blocks: toPageBlocks(row.blocks, mediaContext(emdash)),
        paths: await translatedPaths("pages", asText(row.id), pagePath),
        cacheHint
    };
}

export interface Category {
    slug: string;
    label: string;
    href: string;
}

export interface ArticleCard {
    href: string;
    title: string;
    excerpt: string;
    cover: Picture | null;
    category: Category | null;
    // 发布日期：iso 给搜索引擎，text 给人看
    date: { iso: string; text: string } | null;
}

export const pageSize = 12;

const categoryPath = (locale: Locale, slug: string) => `${articlesPath(locale)}/category/${slug}`;

function toCard(data: Row, locale: Locale, context: Context): ArticleCard {
    const terms = data.terms as Record<string, { slug: string; label: string }[]> | undefined;
    const category = terms?.category?.[0];
    const published = data.publishedAt ? new Date(data.publishedAt as string | Date) : null;
    return {
        href: articlePath(locale, asText(data.slug)),
        title: asText(data.title),
        excerpt: asText(data.excerpt),
        cover: toPicture(data.cover, context),
        category: category
            ? { slug: category.slug, label: category.label, href: categoryPath(locale, category.slug) }
            : null,
        date: published && {
            iso: published.toISOString(),
            text: published.toLocaleDateString(localeInfo[locale].htmlLang, {
                dateStyle: "long",
                timeZone: "Asia/Shanghai"
            })
        }
    };
}

/** 文章列表：按发布时间从新到旧，可以只看一个分类。分类不存在或页码超出时返回 null */
export async function loadArticles(
    locale: Locale,
    emdash: Emdash | undefined,
    { page = 1, category, limit = pageSize }: { page?: number; category?: string; limit?: number } = {}
) {
    const [list, terms] = await Promise.all([
        getEmDashCollection("posts", {
            locale,
            status: "published",
            orderBy: { published_at: "desc" },
            limit,
            offset: (page - 1) * limit,
            ...(category ? { where: { category } } : {})
        }),
        getTaxonomyTermsWithCacheHint("category", { locale })
    ]);
    if (list.error) throw list.error;
    const current = category ? terms.data.find(term => term.slug === category) : undefined;
    if ((category && !current) || (page > 1 && !list.entries.length)) return null;
    return {
        articles: list.entries.map(entry => toCard(rowOf(entry), locale, mediaContext(emdash))),
        // 没有文章的分类不出现在筛选里
        categories: terms.data
            .filter(term => term.count || term === current)
            .map(({ slug, label }): Category => ({ slug, label, href: categoryPath(locale, slug) })),
        current: current && { slug: current.slug, label: current.label, href: categoryPath(locale, current.slug) },
        page,
        hasMore: list.hasMore ?? false,
        cacheHint: mergeHints(list.cacheHint, terms.cacheHint)
    };
}

export async function loadArticle(locale: Locale, slug: string, emdash: Emdash | undefined) {
    const { entry, cacheHint } = await getEmDashEntry("posts", slug, { locale });
    const row = entry && rowOf(entry);
    if (row?.locale !== locale) return null;
    return {
        head: head(row, withSiteName(locale, asText(row.title)), row.excerpt),
        article: toCard(row, locale, mediaContext(emdash)),
        tags: ((row.terms as Record<string, { label: string }[]> | undefined)?.tag ?? []).map(({ label }) => label),
        content: row.content as PortableTextBlock[] | undefined,
        updatedAt: row.updatedAt ? new Date(row.updatedAt as string | Date) : null,
        paths: await translatedPaths("posts", asText(row.id), articlePath),
        cacheHint
    };
}

interface SitemapEntry {
    lastModified: string;
    // 同一内容各语言版本的地址
    paths: Partial<Record<Locale, string>>;
}

/** 站点地图：全部已发布、允许收录的页面与文章，同一内容的几种语言归在一起 */
export async function loadSitemap(): Promise<SitemapEntry[]> {
    const sources = [
        { collection: "pages", toPath: pagePath },
        { collection: "posts", toPath: articlePath }
    ] as const;
    const lists = await Promise.all(
        sources.flatMap(({ collection, toPath }) =>
            locales.map(async locale => {
                const { entries, error } = await getEmDashCollection(collection, { locale, status: "published" });
                if (error) throw error;
                return entries
                    .map(rowOf)
                    .filter(data => !getSeoMeta({ data }).robots)
                    .map(data => ({
                        group: asText(data.translationGroup) || asText(data.id),
                        locale,
                        path: toPath(locale, asText(data.slug)),
                        updatedAt: new Date(data.updatedAt as string | Date).toISOString()
                    }));
            })
        )
    );
    const groups = new Map<string, SitemapEntry>();
    for (const { group, locale, path, updatedAt } of lists.flat()) {
        const entry = groups.get(group) ?? { lastModified: updatedAt, paths: {} };
        entry.paths[locale] = path;
        if (updatedAt > entry.lastModified) entry.lastModified = updatedAt;
        groups.set(group, entry);
    }
    return [...groups.values()];
}
