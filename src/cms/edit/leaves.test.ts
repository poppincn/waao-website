import { describe, expect, it } from "vitest";
import { leavesOf, squash } from "./leaves";

const row = {
    _type: "platform",
    _key: "a",
    code: "PLATFORM",
    title: "第一行\n第二行",
    facts: [{ title: "" }, { title: "登顶 热搜", text: "获 2025：年度奖" }],
    screens: [{ image: { alt: "截图", meta: { storageKey: "k.webp" } }, caption: "图注" }]
};

describe("页面上看到的内容对应哪个字段", () => {
    const leaves = leavesOf(row);
    const at = (text: string) => leaves.filter(({ texts }) => texts.includes(squash(text))).map(({ path }) => path);

    it("找得到列表里的某一项，空着的不算", () => {
        expect(at("登顶热搜")).toEqual([["facts", 1, "title"]]);
        expect(leaves.some(({ path }) => path[1] === 0 && path[0] === "facts")).toBe(false);
    });

    it("分行显示、按冒号拆开显示的也对得上", () => {
        expect(at("第二行")).toEqual([["title"]]);
        expect(at("第一行第二行")).toEqual([["title"]]);
        expect(at("年度奖")).toEqual([["facts", 1, "text"]]);
    });

    it("前面带斜杠的栏目名也对得上", () => expect(at("/ PLATFORM")).toEqual([["code"]]));

    it("图片按媒体库的键找，替代文本显示成图注时也能点", () => {
        expect(leaves.find(({ media }) => media === "k.webp")?.path).toEqual(["screens", 0, "image"]);
        expect(at("截图")).toEqual([["screens", 0, "image"]]);
    });

    it("认不出的区块没有字段", () => expect(leavesOf({ _type: "gone", _key: "b" })).toEqual([]));
});
