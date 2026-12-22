import { validateSeed, type SeedFile } from "emdash/seed";
import { describe, expect, it } from "vitest";
import { blocks, type BlockName } from "../src/cms/blocks.ts";
import { decode, encode, type Data, type Shape } from "../src/cms/fields.ts";
import { locales } from "../src/i18n/locales.ts";
import { content, pages } from "./content.ts";
import { homes } from "./home.ts";
import { pagesOf } from "./pages.ts";
import { schema } from "./schema.ts";

// 只留结构：数组逐项比，图片与视频的路径四种语言必须相同，文字只看有没有
function outline(value: unknown, key = ""): unknown {
    if (Array.isArray(value)) return value.map(item => outline(item, key));
    if (value && typeof value === "object")
        return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, outline(item, name)]));
    if (typeof value !== "string") return value;
    return /\.(webp|jpg|png|mp4|svg)$/.test(value) || value === "" ? value : "文字";
}

describe("建站时导入的内容", () => {
    it("内容结构与内容都能通过 EmDash 的校验", () => {
        expect(validateSeed(schema as SeedFile).errors).toEqual([]);
        expect(validateSeed(content).errors).toEqual([]);
        expect(validateSeed(pages).errors).toEqual([]);
    });

    it.each(locales)("%s 的首页与简体中文结构一致", locale => {
        expect(outline(homes[locale])).toEqual(outline(homes["zh-Hans"]));
    });

    it.each(locales)("%s 的独立页面与简体中文结构一致", locale => {
        const toOutline = (item: typeof locale) =>
            pagesOf(item).map(({ slug, blocks }) => ({
                slug,
                // 站内链接带着语言前缀，各语言本来就不同
                blocks: outline(JSON.parse(JSON.stringify(blocks).replaceAll(`"/${item}/`, '"/')))
            }));
        expect(toOutline(locale)).toEqual(toOutline("zh-Hans"));
    });

    it.each(locales)("%s 的首页存进后台再读出来不变", locale => {
        for (const { type, data } of homes[locale].blocks) {
            const shape = blocks[type as BlockName].shape as Shape;
            const row = encode(shape, data as unknown as Data<Shape>);
            expect(decode(shape, row, { mediaUrl: key => key }), type).toEqual(data);
        }
    });
});
