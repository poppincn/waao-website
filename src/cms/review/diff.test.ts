import { describe, expect, it } from "vitest";
import { compare, diffParagraphs, diffText, same, without, type Row } from "./diff";

const image = (key: string, alt = "") => ({ id: key, meta: { storageKey: key, caption: null }, alt });
const platform = (extra: Row = {}): Row => ({
    _type: "platform",
    _version: 1,
    _key: "p",
    title: "平台",
    facts: [
        { title: "一", text: "甲" },
        { title: "二", text: "乙" }
    ],
    ...extra
});
const block = (key: string, title = key): Row => ({ _type: "global", _version: 1, _key: key, title });
const page = (...blocks: Row[]): Row => ({ title: "首页", description: null, blocks });

const ids = (live: Row, draft: Row) =>
    compare("pages", live, draft).flatMap(group => group.changes.map(change => change.id));
const undoAll = (live: Row, draft: Row) => {
    const groups = compare("pages", live, draft);
    return without(draft, groups, new Set(groups.flatMap(group => group.changes.map(change => change.id))));
};

describe("比较草稿与线上版", () => {
    it("没填、空文字和 null 不算改动，媒体只看文件与替代文本", () => {
        expect(ids(page(platform()), { ...page(platform()), description: "" })).toEqual([]);
        expect(same(image("a"), { ...image("a"), width: 100 })).toBe(true);
        expect(same(image("a"), image("a", "新的替代文本"))).toBe(false);
    });

    it("细到区块里每一条的每一栏", () => {
        const draft = page(
            platform({
                facts: [
                    { title: "一", text: "甲" },
                    { title: "二", text: "丙" }
                ]
            })
        );
        const [group] = compare("pages", page(platform()), draft);
        expect(group!.label).toBe("平台介绍");
        expect(group!.changes.map(change => change.label)).toEqual(["实力说明 2 · 说明"]);
    });

    it("条数变了或换了顺序，整组算一处", () => {
        const facts = platform().facts as Row[];
        expect(ids(page(platform()), page(platform({ facts: [...facts].reverse() })))).toEqual(["blocks.p.facts"]);
        expect(ids(page(platform()), page(platform({ facts: facts.slice(1) })))).toEqual(["blocks.p.facts"]);
    });

    it("新增、删除和移动区块", () => {
        const live = page(block("a"), block("b"), block("c"));
        expect(ids(live, page(block("a"), block("b"), block("x"), block("c")))).toEqual(["blocks.x"]);
        expect(ids(live, page(block("a"), block("c")))).toEqual(["blocks.b"]);
        expect(ids(live, page(block("c"), block("a"), block("b")))).toEqual(["blocks.order"]);
    });

    it("地址改了也列出来", () => {
        const live = { ...page(), _slug: "about" };
        expect(ids(live, { ...live, _slug: "about-us" })).toEqual(["pages._slug"]);
        expect(ids(live, page())).toEqual([]);
    });
});

describe("去掉不要的改动", () => {
    const live = page(platform(), block("a"), block("b"), block("c"));

    it("全部去掉就和线上一样", () => {
        for (const draft of [
            { ...live, title: "新标题", description: "新描述" },
            page(
                platform({
                    title: "新",
                    facts: [
                        { title: "一", text: "丁" },
                        { title: "三", text: "乙" }
                    ]
                }),
                block("a"),
                block("b"),
                block("c")
            ),
            page(block("x"), block("c", "改"), platform(), block("y"), block("a")),
            page(block("b")),
            page()
        ])
            expect(same(undoAll(live, draft), live)).toBe(true);
    });

    it("只去掉一处，其余保留，也不改动传进来的草稿", () => {
        const draft = page(platform({ title: "新" }), block("c"), block("a"), block("x"));
        const before = structuredClone(draft);
        const groups = compare("pages", live, draft);
        const keys = (rejected: string[]) =>
            (without(draft, groups, new Set(rejected)).blocks as Row[]).map(item => item._key);
        expect(keys([])).toEqual(["p", "c", "a", "x"]);
        expect(keys(["blocks.b"])).toEqual(["p", "c", "a", "b", "x"]);
        expect(keys(["blocks.x"])).toEqual(["p", "c", "a"]);
        expect(keys(["blocks.order"])).toEqual(["p", "a", "x", "c"]);
        expect(draft).toEqual(before);
    });
});

describe("标出改了哪几个字", () => {
    const changed = (text: string, other: string) =>
        diffText(text, other).map(side => side.filter(piece => piece.changed).map(piece => piece.text));

    it("中文按字，西文和数字按词", () => {
        expect(changed("收藏超过 600 万", "收藏超过 700 万")).toEqual([["600"], ["700"]]);
        expect(changed("精品短剧创作", "精品短剧的创作")).toEqual([[], ["的"]]);
    });

    it("几乎全改时整段标出", () => {
        expect(changed("旧的一句话", "完全不同")).toEqual([["旧的一句话"], ["完全不同"]]);
        expect(changed("", "新写的")).toEqual([[], ["新写的"]]);
    });

    it("正文按段落比，没改的合在一起", () => {
        const text = (key: string, value: string) => ({
            _type: "block",
            _key: key,
            style: "normal",
            children: [{ _type: "span", _key: `${key}s`, text: value }]
        });
        const result = diffParagraphs(
            [text("1", "一"), text("2", "二"), text("3", "三")],
            [text("7", "一"), text("8", "二"), text("9", "三改"), text("10", "四")]
        );
        expect(result.map(item => (item.type === "same" ? item.count : [item.before?.text, item.after?.text]))).toEqual(
            [2, ["三", "三改"], [undefined, "四"]]
        );
    });
});
