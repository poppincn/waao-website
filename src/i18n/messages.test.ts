import { describe, expect, it } from "vitest";
import { messages } from ".";
import { locales } from "./locales";

type Node = string | readonly Node[] | { readonly [key: string]: Node };

// 逐条比对结构：键相同、数组长度相同、占位符相同
function compare(source: Node, target: Node, path: string, problems: string[]) {
    if (typeof source === "string") {
        if (typeof target !== "string") return void problems.push(`${path}: 应为字符串`);
        const want = (source.match(/\{\w+\}/g) ?? []).sort().join();
        const got = (target.match(/\{\w+\}/g) ?? []).sort().join();
        if (want !== got) problems.push(`${path}: 占位符应为 [${want}]，实际 [${got}]`);
        if (source !== "" && target.trim() === "") problems.push(`${path}: 译文为空`);
        return;
    }
    if (Array.isArray(source)) {
        if (!Array.isArray(target)) return void problems.push(`${path}: 应为数组`);
        if (source.length !== target.length) problems.push(`${path}: 应有 ${source.length} 项，实际 ${target.length}`);
        source.forEach(
            (item, index) => target[index] !== undefined && compare(item, target[index], `${path}[${index}]`, problems)
        );
        return;
    }
    if (typeof target !== "object" || Array.isArray(target)) return void problems.push(`${path}: 应为对象`);
    const record = source as Record<string, Node>;
    const other = target as Record<string, Node>;
    for (const key of new Set([...Object.keys(record), ...Object.keys(other)])) {
        if (!(key in other)) problems.push(`${path}.${key}: 缺少`);
        else if (!(key in record)) problems.push(`${path}.${key}: 多余`);
        else compare(record[key], other[key], `${path}.${key}`, problems);
    }
}

describe("四种语言的文案结构一致", () => {
    for (const locale of locales) {
        it(locale, () => {
            const problems: string[] = [];
            compare(messages["zh-Hans"] as Node, messages[locale] as Node, locale, problems);
            expect(problems).toEqual([]);
        });
    }
});

describe("文案里不出现已弃用的口号与标语", () => {
    for (const locale of locales) {
        it(locale, () => {
            expect(JSON.stringify(messages[locale])).not.toMatch(
                /审美为魂|審美為魂|AI\s*驱动|AI\s*驅動|生态创领者|生態領航者|pioneer of premium|先導者/i
            );
        });
    }
});
