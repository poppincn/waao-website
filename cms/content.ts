// 写进后台的初始内容：四种语言的首页、独立页面、顶栏导航和文章分类。每一批只导入一次，之后的改动都在后台，不再回写到这里。
import type { SeedFile, SeedMenu, SeedTaxonomy } from "emdash/seed";
import { blocks, version } from "../src/cms/blocks.ts";
import { encode, type Data, type Shape } from "../src/cms/fields.ts";
import { defaultLocale, localePath, locales, type Locale } from "../src/i18n/locales.ts";
import { homes } from "./home.ts";
import { pagesOf, texts, type Block } from "./pages.ts";

const categories: { slug: string; label: Record<Locale, string> }[] = [
    {
        slug: "news",
        label: { "zh-Hans": "公司新闻", "zh-Hant": "公司新聞", en: "Company news", ja: "会社ニュース" }
    },
    {
        slug: "events",
        label: { "zh-Hans": "活动与获奖", "zh-Hant": "活動與獲獎", en: "Events & awards", ja: "イベントと受賞" }
    },
    {
        slug: "insights",
        label: { "zh-Hans": "行业观点", "zh-Hant": "產業觀點", en: "Insights", ja: "業界の視点" }
    }
];

const categoryLabel: Record<Locale, string> = {
    "zh-Hans": "分类",
    "zh-Hant": "分類",
    en: "Categories",
    ja: "カテゴリー"
};

// 文件里的图片与视频写的是 media/ 下的路径，换成导入时上传的写法
function withMedia(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(withMedia);
    if (!value || typeof value !== "object") return value;
    if ("src" in value) {
        const { src, alt } = value as { src: string; alt?: string };
        return { $media: { file: src, ...(alt ? { alt } : {}) } };
    }
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withMedia(item)]));
}

const localized = (id: string, locale: Locale) => ({
    id: `${id}:${locale}`,
    locale,
    ...(locale === defaultLocale ? {} : { translationOf: `${id}:${defaultLocale}` })
});

const toBlock = ({ type, data }: Block) => {
    const shape = Object.fromEntries(Object.entries(blocks[type].shape).filter(([key]) => key in data)) as Shape;
    return {
        _type: type,
        _version: version,
        _key: type,
        ...(withMedia(encode(shape, data as Data<Shape>)) as object)
    };
};

const menu = (locale: Locale, items: { label: string; url: string }[]): SeedMenu => ({
    ...localized("menu", locale),
    name: "primary",
    label: "顶栏导航",
    items: items.map(item => ({ type: "custom", ...item }))
});

/** 首页、导航与分类 */
export const content = {
    version: "1",
    defaultLocale,
    settings: { title: "哇奥文化", tagline: "广州哇奥文化有限公司" },
    menus: locales.map(locale => {
        const { nav } = texts[locale];
        const root = localePath(locale);
        return menu(locale, [
            { label: nav.works, url: `${root}works` },
            { label: nav.platform, url: `${root}#platform` },
            { label: nav.about, url: `${root}about` },
            { label: nav.faq, url: `${root}faq` }
        ]);
    }),
    taxonomies: locales.map((locale): SeedTaxonomy => ({
        ...localized("category", locale),
        name: "category",
        label: categoryLabel[locale],
        hierarchical: false,
        collections: ["posts"],
        terms: categories.map(({ slug, label }) => ({
            ...localized(`category-${slug}`, locale),
            slug,
            label: label[locale]
        }))
    })),
    content: {
        pages: locales.map(locale => ({
            ...localized("home", locale),
            slug: "home",
            status: "published",
            data: {
                title: homes[locale].title,
                description: homes[locale].description,
                blocks: homes[locale].blocks.map(block => toBlock(block as unknown as Block))
            }
        }))
    }
} satisfies SeedFile;

/** 作品、关于我们、常见问题 */
export const pages = {
    version: "1",
    defaultLocale,
    content: {
        pages: locales.flatMap(locale =>
            pagesOf(locale).map(({ slug, title, description, blocks }) => ({
                ...localized(slug, locale),
                slug,
                status: "published",
                data: { title, description, blocks: blocks.map(toBlock) }
            }))
        )
    }
} satisfies SeedFile;

/** 2.0.0 建站时的导航，都是首页里的锚点。没有人改过的话，导入独立页面时一起换成上面的新导航 */
export const firstNav = (locale: Locale) =>
    homes[locale].nav.map(({ label, anchor }) => ({ label, url: `${localePath(locale)}#${anchor}` }));
