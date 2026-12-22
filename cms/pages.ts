// 作品、关于我们、常见问题这几页的初始内容：第一次部署时导入一次，之后以后台为准。
// 文字在 cms/pages/，和首页相同的部分直接取首页的。还没有资料的项目值留空，后台能看到名称、网站上不显示。
import type { BlockData, BlockName } from "../src/cms/blocks.ts";
import type { Picture } from "../src/cms/fields.ts";
import { localePath, type Locale } from "../src/i18n/locales.ts";
import { homes } from "./home.ts";
import en from "./pages/en.json" with { type: "json" };
import ja from "./pages/ja.json" with { type: "json" };
import zhHans from "./pages/zh-Hans.json" with { type: "json" };
import zhHant from "./pages/zh-Hant.json" with { type: "json" };

export const texts = { "zh-Hans": zhHans, "zh-Hant": zhHant, en, ja } satisfies Record<Locale, unknown>;

export type Block = { [N in BlockName]: { type: N; data: Partial<BlockData<N>> } }[BlockName];

interface Page {
    slug: string;
    title: string;
    description: string;
    blocks: Block[];
}

const picture = (src: string, width: number, height: number, alt: string): Picture => ({ src, width, height, alt });

function homeBlock<N extends BlockName>(locale: Locale, type: N): BlockData<N> {
    const found = homes[locale].blocks.find(block => block.type === type);
    if (!found) throw new Error(`${locale} 的首页没有 ${type}`);
    return found.data as unknown as BlockData<N>;
}

export function pagesOf(locale: Locale): Page[] {
    const { works, rosa, about, faq } = texts[locale];
    const world = homeBlock(locale, "world");
    const global = homeBlock(locale, "global");
    const culture = homeBlock(locale, "culture");
    const [impact] = homeBlock(locale, "impact").cases;
    const [office] = homeBlock(locale, "journey").steps[0].pictures;
    const [caroline, arthur] = world.characters;
    const root = localePath(locale);
    // 留空就沿用首页的，见 src/cms/content.ts
    const contact: Block = { type: "contact", data: {} };
    // 英文的 M 紧跟数字，其余语言的「万」和数字之间留空
    const unit = /^[A-Z]/.test(impact.unit) ? impact.unit : ` ${impact.unit}`;

    return [
        {
            slug: "works",
            title: works.title,
            description: works.description,
            blocks: [
                {
                    type: "works",
                    data: {
                        code: "WORKS",
                        label: "WAAO Culture",
                        title: works.heading,
                        lead: global.lead,
                        features: [
                            {
                                title: "Rosa & Tigris",
                                line: rosa.line,
                                image: world.kingdom,
                                stats: [],
                                href: `${root}works/rosa-and-tigris`
                            },
                            {
                                title: "The Tenth Loop",
                                line: works.tenthLoop,
                                image: picture("works/tenth-loop.webp", 463, 652, "The Tenth Loop"),
                                stats: [{ label: impact.label, value: `${impact.value}${unit}` }, ...impact.stats],
                                href: ""
                            }
                        ],
                        wallTitle: global.label,
                        posters: global.posters.map(poster => ({ ...poster, href: "" }))
                    }
                },
                contact
            ]
        },
        {
            slug: "works/rosa-and-tigris",
            title: rosa.title,
            description: rosa.description,
            blocks: [
                {
                    type: "work",
                    data: {
                        code: "WORKS",
                        label: rosa.label,
                        title: "Rosa & Tigris",
                        line: rosa.line,
                        pictures: [
                            picture("rosa/caroline-portrait.webp", 702, 941, caroline.name),
                            picture("rosa/arthur-portrait.webp", 752, 941, arthur.name)
                        ],
                        facts: rosa.facts,
                        synopsis: rosa.synopsis
                    }
                },
                { type: "world", data: world },
                contact
            ]
        },
        {
            slug: "about",
            title: about.title,
            description: about.description,
            blocks: [
                {
                    type: "profile",
                    data: {
                        code: "ABOUT",
                        label: about.label,
                        title: about.heading,
                        statement: culture.paragraphs[0],
                        picture: office,
                        factsTitle: about.factsTitle,
                        facts: about.facts,
                        honoursTitle: about.honoursTitle,
                        honours: about.honours
                    }
                },
                // 第一段已经在公司档案里
                { type: "culture", data: { ...culture, paragraphs: culture.paragraphs.slice(1) } },
                { type: "education", data: homeBlock(locale, "education") },
                contact
            ]
        },
        {
            slug: "faq",
            title: faq.title,
            description: faq.description,
            blocks: [
                {
                    type: "faq",
                    data: {
                        code: "FAQ",
                        label: "WAAO Culture",
                        title: faq.title,
                        lead: faq.lead,
                        items: faq.items
                    }
                },
                contact
            ]
        }
    ];
}
