// 后台的内容结构：内容只有「页面」和「文章」两类（负责人 2026-12-22）。
// 这里是唯一的定义，部署时由 scripts/cms.ts 写进数据库；后台里不直接改结构。
import type { SeedFile } from "emdash/seed";
import { blocks, version } from "../src/cms/blocks.ts";
import { fieldsOf } from "../src/cms/fields.ts";
import { defaultLocale } from "../src/i18n/locales.ts";

const supports: ["drafts", "revisions", "preview", "scheduling", "seo"] = [
    "drafts",
    "revisions",
    "preview",
    "scheduling",
    "seo"
];

export const schema = {
    version: "1",
    defaultLocale,
    blockTypes: Object.entries(blocks).map(([slug, { label, description, shape }]) => ({
        slug,
        label,
        description,
        category: "官网区块",
        currentVersion: version,
        versions: [{ version, fields: fieldsOf(shape) }]
    })),
    collections: [
        {
            slug: "pages",
            label: "页面",
            labelSingular: "页面",
            description: "由区块拼成，例如首页、关于我们、常见问题和作品介绍。首页的地址固定是 home。",
            icon: "file-text",
            sortOrder: 1,
            supports,
            urlPattern: "/{slug}",
            fields: [
                { slug: "title", label: "标题", type: "string", required: true },
                { slug: "description", label: "描述（搜索结果和分享卡片里显示）", type: "text" },
                { slug: "blocks", label: "区块", type: "blocks", validation: { allowedTypes: Object.keys(blocks) } }
            ]
        },
        {
            slug: "posts",
            label: "文章",
            labelSingular: "文章",
            description: "公司新闻、活动与获奖、行业观点等，发布后出现在 /articles。",
            icon: "newspaper",
            sortOrder: 2,
            supports,
            urlPattern: "/articles/{slug}",
            dateField: "publishedAt",
            fields: [
                { slug: "title", label: "标题", type: "string", required: true },
                { slug: "excerpt", label: "摘要（列表、搜索结果和分享卡片里显示）", type: "text" },
                { slug: "cover", label: "封面", type: "image" },
                { slug: "content", label: "正文", type: "portableText" }
            ]
        }
    ],
    taxonomies: [
        {
            name: "category",
            label: "分类",
            labelSingular: "分类",
            hierarchical: false,
            collections: ["posts"],
            locale: defaultLocale
        },
        {
            name: "tag",
            label: "标签",
            labelSingular: "标签",
            hierarchical: false,
            collections: ["posts"],
            locale: defaultLocale
        }
    ]
} satisfies SeedFile;
