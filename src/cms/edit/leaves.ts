// 点了页面上的一段字或一张图，是在改哪一个字段：拿看到的内容和区块里存的内容对。
// 页面组件不用为了编辑多写任何标记；对不上的（比如三维海报），选中整个区块
import { blocks, type BlockName } from "../blocks";
import { fieldsOf, type FieldDefinition, type MediaValue } from "../fields";
import type { BlockRow } from "../page-blocks";
import type { Path } from "./protocol";

export interface Leaf {
    path: Path;
    // 可能显示成的几段文字
    texts: string[];
    // 图片或视频在媒体库里的键
    media?: string;
}

/** 只比字，不比空白；「/ 栏目名」这样的前缀也不算 */
export const squash = (text: string) => text.replace(/\s+/g, "").replace(/^\/(?=.)/, "");

// 一行一条的字段拆开显示，「名称：数值」显示成两段
function textsOf(value: string): string[] {
    const lines = value.split("\n");
    const sides = lines.flatMap(line => {
        const at = line.search(/[：:]/);
        return at < 0 ? [] : [line.slice(0, at), line.slice(at + 1)];
    });
    return [...new Set([value, ...lines, ...sides].map(squash).filter(Boolean))];
}

function walk(fields: FieldDefinition[], row: Record<string, unknown>, path: Path): Leaf[] {
    return fields.flatMap((field): Leaf[] => {
        const value = row[field.slug];
        const here = [...path, field.slug];
        if (field.type === "repeater")
            return (Array.isArray(value) ? (value as Record<string, unknown>[]) : []).flatMap((item, index) =>
                walk(field.validation!.subFields as FieldDefinition[], item, [...here, index])
            );
        if (field.type === "image") {
            const media = (value as MediaValue | null | undefined)?.meta?.storageKey;
            const alt = (value as MediaValue | null | undefined)?.alt;
            return media ? [{ path: here, media, texts: alt ? [squash(alt)] : [] }] : [];
        }
        return typeof value === "string" && value.trim() ? [{ path: here, texts: textsOf(value) }] : [];
    });
}

export const leavesOf = (row: BlockRow): Leaf[] => {
    const definition = blocks[row._type as BlockName];
    return definition ? walk(fieldsOf(definition.shape), row, []) : [];
};

export const samePath = (a: Path | undefined, b: Path | undefined) => JSON.stringify(a) === JSON.stringify(b);
