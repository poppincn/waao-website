// 第一次建站时写进后台的内容：四种语言的首页、顶栏导航和文章分类。之后的改动都在后台，不再回写到这里。
import type { SeedFile, SeedMenu, SeedTaxonomy } from "emdash/seed";
import { blocks, version, type BlockName } from "../src/cms/blocks.ts";
import { encode, type Data, type Shape } from "../src/cms/fields.ts";
import { defaultLocale, localePath, locales, type Locale } from "../src/i18n/locales.ts";
import en from "./home/en.json" with { type: "json" };
import ja from "./home/ja.json" with { type: "json" };
import zhHans from "./home/zh-Hans.json" with { type: "json" };
import zhHant from "./home/zh-Hant.json" with { type: "json" };

export const homes = { "zh-Hans": zhHans, "zh-Hant": zhHant, en, ja } satisfies Record<Locale, unknown>;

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

export const content = {
    version: "1",
    defaultLocale,
    settings: { title: "哇奥文化", tagline: "广州哇奥文化有限公司" },
    menus: locales.map((locale): SeedMenu => ({
        ...localized("menu", locale),
        name: "primary",
        label: "顶栏导航",
        items: homes[locale].nav.map(({ label, anchor }) => ({
            type: "custom",
            label,
            url: `${localePath(locale)}#${anchor}`
        }))
    })),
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
                blocks: homes[locale].blocks.map(({ type, data }) => ({
                    _type: type,
                    _version: version,
                    _key: type,
                    ...(withMedia(
                        encode(blocks[type as BlockName].shape as Shape, data as unknown as Data<Shape>)
                    ) as object)
                }))
            }
        }))
    }
} satisfies SeedFile;
