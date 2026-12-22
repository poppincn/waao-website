// 检查一页里搜索引擎和 AI 会用到的内容。只报确实要处理的事，不打分。几页之间的比较在 audit.ts
import type { PortableTextBlock } from "emdash";
import { locales, type Locale } from "../../i18n/locales";
import type { PageBlock } from "../blocks";
import { blank, isPicture, type Pair } from "../fields";

export type Issue =
    // 没有描述，搜索结果里显示什么由搜索引擎自己挑
    | { kind: "description-missing" }
    | { kind: "title-long" | "description-long"; width: number; limit: number }
    // 图片没有替代文本
    | { kind: "alt"; count: number }
    // 名称写好了、内容还空着的项目，网站上不显示
    | { kind: "unfilled"; items: string[] }
    // 还没有这些语言的版本
    | { kind: "untranslated"; locales: Locale[] }
    // 简体中文后来改过文字，这种语言还没跟上
    | { kind: "outdated" }
    // 指向本站、但打不开的链接
    | { kind: "links-broken"; links: string[] }
    // 指向旧地址的链接，还能打开，但要多跳一次
    | { kind: "links-moved"; links: { from: string; to: string }[] }
    // 和别的页面一字不差，搜索引擎分不出该显示哪一页
    | { kind: "title-duplicate" | "description-duplicate"; titles: string[] }
    | { kind: "noindex" };

/** 按显示宽度算，汉字和假名算两个西文字符 */
export const width = (text: string) =>
    [...text].reduce((total, char) => total + (char.codePointAt(0)! > 0x2e7f ? 2 : 1), 0);

// 搜索结果的大致显示宽度；超出不影响收录，只是后面的看不到
const limits = { title: 60, description: 160 };

const isPair = (value: object): value is Pair =>
    "label" in value && "value" in value && Object.keys(value).length === 2;

// 列表里的一项写了名称、标题或图注时，图片旁边就有这段文字，替代文本可以不写
const isNamed = (value: object) =>
    (["title", "name", "caption"] as const).some(key => (value as Record<string, unknown>)[key]);

/** 走一遍区块里的每个值，数没有说明的图片，收集还没填的项目 */
function walk(value: unknown, found: { pictures: Set<string>; unfilled: string[] }, named = false) {
    if (Array.isArray(value))
        value.forEach(item => walk(item, found, named || (item && typeof item === "object" && isNamed(item))));
    else if (value && typeof value === "object") {
        if (isPicture(value)) {
            if (!named && value.src !== blank.src && !value.alt.trim()) found.pictures.add(value.src);
        } else if (isPair(value)) {
            if (value.label && !value.value) found.unfilled.push(value.label);
        } else Object.values(value).forEach(item => walk(item, found, named));
    }
}

export interface Checked {
    title: string;
    description: string;
    noindex: boolean;
    blocks: PageBlock[];
    content: PortableTextBlock[];
}

export function check({ title, description, noindex, blocks, content }: Checked): Issue[] {
    const issues: Issue[] = [];
    const found = { pictures: new Set<string>(), unfilled: [] as string[] };
    for (const node of content as { _type: string; _key: string; alt?: string; asset?: { alt?: string } }[])
        if (node._type === "image" && !(node.alt || node.asset?.alt)?.trim()) found.pictures.add(node._key);
    for (const block of blocks) {
        walk(block.data, found);
        if (block.type === "faq")
            found.unfilled.push(
                ...block.data.items
                    .filter(({ question, answer }) => question && !answer)
                    .map(({ question }) => question)
            );
    }
    if (noindex) issues.push({ kind: "noindex" });
    if (!description.trim()) issues.push({ kind: "description-missing" });
    for (const [kind, text] of [
        ["title", title],
        ["description", description]
    ] as const)
        if (width(text) > limits[kind]) issues.push({ kind: `${kind}-long`, width: width(text), limit: limits[kind] });
    if (found.pictures.size) issues.push({ kind: "alt", count: found.pictures.size });
    if (found.unfilled.length) issues.push({ kind: "unfilled", items: found.unfilled });
    return issues;
}

export const missingLocales = (have: Locale[]) => locales.filter(locale => !have.includes(locale));
