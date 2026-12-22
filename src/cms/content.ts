// 服务端从后台取内容，换成页面组件要的形状。页面文件（src/pages）只调用这里。
import {
    getEmDashCollection,
    getEmDashEntry,
    getMenuWithCacheHint,
    getSeoMeta,
    getTaxonomyTermsWithCacheHint,
    getTranslations,
    type CacheHint as EmdashHint,
    type PortableTextBlock
} from "emdash";
import QRCode from "qrcode";
import { defaultLocale, localeInfo, localePath, locales, type Locale } from "../i18n/locales";
import { messages } from "../i18n";
import type { Site } from "../lib/site-context";
import { blocks as blockTypes, type BlockName, type PageBlock } from "./blocks";
import { decode, toPicture, type Context, type Picture } from "./fields";
import { loadSizes, mediaTag, type Sizes } from "./images";
import { picturesIn, shareImage, type ShareImage } from "./share-image";

export const homeSlug = "home";

type Row = Record<string, unknown>;
const rowOf = (entry: { data: object }) => entry.data as Row;
const asText = (value: unknown) => (typeof value === "string" ? value : "");

export interface Head {
    title: string;
    description: string;
    // 分享时显示的图；空着用全站通用的那张
    image: ShareImage | null;
    noindex: boolean;
}

interface Emdash {
    getPublicMediaUrl?: (storageKey: string) => string;
}

// 多一项 maxAge：图片还没缩好的页面只存一小会儿，之后重新渲染一次
export interface CacheHint extends EmdashHint {
    maxAge?: number;
}

async function mediaContext(
    emdash: Emdash | undefined
): Promise<Context & Pick<Sizes, "card"> & { hint: () => CacheHint }> {
    const sizes = await loadSizes();
    return {
        mediaUrl: key => {
            const version = sizes.version(key);
            const url = emdash?.getPublicMediaUrl?.(key) ?? `/_emdash/api/media/file/${key}`;
            return version ? `${url}?v=${version}` : url;
        },
        widths: sizes.widths,
        card: sizes.card,
        // 页面里的图都换算完再取
        hint: () => ({ tags: [mediaTag], ...(sizes.make() ? { maxAge: 60 } : {}) })
    };
}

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
    const ages = hints.flatMap(hint => hint?.maxAge ?? []);
    return {
        tags: [...new Set(hints.flatMap(hint => hint?.tags ?? []))],
        ...(ages.length ? { maxAge: Math.min(...ages) } : {}),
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
export const feedPath = (locale: Locale) => `${localePath(locale)}rss.xml`;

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
        image: seo.ogImage ? { src: seo.ogImage } : null,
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
        home(locale, await mediaContext(emdash))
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

/** 首页以外的「合作洽谈」留空的栏目沿用首页的，联系方式改一处就够 */
export function inheritContact(blocks: PageBlock[], front: PageBlock[]): PageBlock[] {
    const source = front.find(block => block.type === "contact")?.data;
    if (!source) return blocks;
    return blocks.map(block => {
        if (block.type !== "contact") return block;
        const own = Object.entries(block.data).filter(([, value]) => value.length);
        return { ...block, data: { ...source, ...Object.fromEntries(own) } };
    });
}

export interface Crumb {
    title: string;
    path: string;
}

// 地址里的上一级也是一个页面时，它就是这一页的上级：/works/rosa-and-tigris 的上级是 /works
async function parentsOf(locale: Locale, slug: string): Promise<{ crumbs: Crumb[]; hints: CacheHint[] }> {
    const parts = slug.split("/");
    const parents = await Promise.all(
        parts.slice(1).map(async (_, index) => {
            const parent = parts.slice(0, index + 1).join("/");
            const { entry, cacheHint } = await getEmDashEntry("pages", parent, { locale });
            const row = entry && rowOf(entry);
            return {
                cacheHint,
                crumb: row?.locale === locale ? { title: asText(row.title), path: pagePath(locale, parent) } : null
            };
        })
    );
    return { crumbs: parents.flatMap(({ crumb }) => crumb ?? []), hints: parents.map(({ cacheHint }) => cacheHint) };
}

export async function loadPage(locale: Locale, slug: string, emdash: Emdash | undefined) {
    const context = await mediaContext(emdash);
    const [{ entry, cacheHint }, front, parents] = await Promise.all([
        getEmDashEntry("pages", slug, { locale }),
        slug === homeSlug ? null : home(locale, context),
        parentsOf(locale, slug)
    ]);
    const row = entry && rowOf(entry);
    // 没有这种语言的版本时后台会退回简体中文，这里当作没有
    if (row?.locale !== locale) return null;
    const own = toPageBlocks(row.blocks, context);
    const blocks = front ? inheritContact(own, front.blocks) : own;
    const title = slug === homeSlug ? asText(row.title) : withSiteName(locale, asText(row.title));
    const meta = head(row, title, row.description);
    return {
        title: asText(row.title),
        // 首页用通用的那张：它就是首屏的样子
        head: { ...meta, image: meta.image ?? (slug === homeSlug ? null : shareImage(picturesIn(own), context)) },
        blocks,
        parents: parents.crumbs,
        updatedAt: row.updatedAt ? new Date(row.updatedAt as string | Date) : null,
        paths: await translatedPaths("pages", asText(row.id), pagePath),
        cacheHint: mergeHints(cacheHint, front?.cacheHint, context.hint(), ...parents.hints)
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
    const [context, list, terms] = await Promise.all([
        mediaContext(emdash),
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
    const articles = list.entries.map(entry => toCard(rowOf(entry), locale, context));
    return {
        articles,
        // 没有文章的分类不出现在筛选里
        categories: terms.data
            .filter(term => term.count || term === current)
            .map(({ slug, label }): Category => ({ slug, label, href: categoryPath(locale, slug) })),
        current: current && { slug: current.slug, label: current.label, href: categoryPath(locale, current.slug) },
        page,
        hasMore: list.hasMore ?? false,
        cacheHint: mergeHints(list.cacheHint, terms.cacheHint, context.hint())
    };
}

// 正文里的图片，存的是文件自己的地址；认不出的（外部图片）原样留着，由 EmDash 显示
interface BodyImage {
    asset?: { url?: string; alt?: string; width?: number; height?: number };
    alt?: string;
    width?: number;
    height?: number;
}

function bodyPicture(node: BodyImage, context: Context): Picture | undefined {
    const { asset } = node;
    const key = asset?.url?.match(/^\/_emdash\/api\/media\/file\/([^/?]+)$/)?.[1];
    const width = node.width ?? asset?.width;
    const height = node.height ?? asset?.height;
    if (!key || !width || !height) return;
    return toPicture({ meta: { storageKey: key }, width, height, alt: node.alt ?? asset?.alt }, context) ?? undefined;
}

const withPictures = (content: PortableTextBlock[] | undefined, context: Context) =>
    content?.map(block => {
        const node = block as BodyImage & { images?: BodyImage[] };
        if (block._type === "image") return { ...block, picture: bodyPicture(node, context) };
        if (block._type !== "gallery") return block;
        return { ...block, images: node.images?.map(item => ({ ...item, picture: bodyPicture(item, context) })) };
    });

export async function loadArticle(locale: Locale, slug: string, emdash: Emdash | undefined) {
    const [context, { entry, cacheHint }] = await Promise.all([
        mediaContext(emdash),
        getEmDashEntry("posts", slug, { locale })
    ]);
    const row = entry && rowOf(entry);
    if (row?.locale !== locale) return null;
    const article = toCard(row, locale, context);
    const content = withPictures(row.content as PortableTextBlock[] | undefined, context);
    const meta = head(row, withSiteName(locale, asText(row.title)), row.excerpt);
    return {
        head: { ...meta, image: meta.image ?? shareImage(picturesIn([article.cover, content]), context) },
        article,
        tags: ((row.terms as Record<string, { label: string }[]> | undefined)?.tag ?? []).map(({ label }) => label),
        content,
        updatedAt: row.updatedAt ? new Date(row.updatedAt as string | Date) : null,
        paths: await translatedPaths("posts", asText(row.id), articlePath),
        cacheHint: mergeHints(cacheHint, context.hint())
    };
}

export interface Listed {
    collection: "pages" | "posts";
    id: string;
    // 同一内容的几种语言是一组
    group: string;
    locale: Locale;
    path: string;
    title: string;
    head: Head;
    blocks: PageBlock[];
    // 文章的正文
    content: PortableTextBlock[];
    updatedAt: string;
}

/** 全部已发布的页面与文章，每种语言各一条，按地址排：首页最前，下级页面跟在上级后面 */
export async function loadAll(emdash: Emdash | undefined): Promise<Listed[]> {
    const context = await mediaContext(emdash);
    const sources = [
        { collection: "pages", toPath: pagePath, description: "description" },
        { collection: "posts", toPath: articlePath, description: "excerpt" }
    ] as const;
    const lists = await Promise.all(
        sources.flatMap(({ collection, toPath, description }) =>
            locales.map(async locale => {
                const { entries, error } = await getEmDashCollection(collection, { locale, status: "published" });
                if (error) throw error;
                return entries.map(rowOf).map((data): Listed => {
                    const title = asText(data.title);
                    return {
                        collection,
                        id: asText(data.id),
                        group: asText(data.translationGroup) || asText(data.id),
                        locale,
                        path: toPath(locale, asText(data.slug)),
                        title,
                        head: head(data, title, data[description]),
                        blocks: toPageBlocks(data.blocks, context),
                        content: (data.content as PortableTextBlock[] | null | undefined) ?? [],
                        updatedAt: new Date(data.updatedAt as string | Date).toISOString()
                    };
                });
            })
        )
    );
    return lists.map(list => list.sort((a, b) => (a.path < b.path ? -1 : 1))).flat();
}

/** 同一内容的几种语言归到一起，顺序按第一次出现的来 */
export function groupTranslations(items: Listed[]): Listed[][] {
    const groups = new Map<string, Listed[]>();
    for (const item of items) groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
    return [...groups.values()];
}
