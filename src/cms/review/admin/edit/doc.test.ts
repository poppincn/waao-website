import { describe, expect, it } from "vitest";
import { blocks, type BlockName } from "../../../blocks";
import { toPageBlocks } from "../../../page-blocks";
import { change, copyOf, move, newBlock, redo, setIn, summaryOf, undo, type Doc, type History } from "./doc";

const doc = (title: string): Doc => ({ title, description: "", blocks: [] });

describe("编辑一页", () => {
    it("改列表里的一项，没动的部分还是原来那份", () => {
        const rows = [
            { _type: "faq", _key: "a", items: [{ question: "一" }, { question: "二" }] },
            { _type: "contact", _key: "b" }
        ];
        const next = setIn(rows, [0, "items", 1, "question"], "改过");
        expect(next[0]!.items![1]).toEqual({ question: "改过" });
        expect(next[0]!.items![0]).toBe(rows[0]!.items![0]);
        expect(next[1]).toBe(rows[1]);
        expect(rows[0]!.items![1]!.question).toBe("二");
    });

    it("原来没有的字段也能填", () => {
        expect(setIn<object>({}, ["picture", "alt"], "合影")).toEqual({ picture: { alt: "合影" } });
    });

    it("上移下移，到头就不动", () => {
        expect(move(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
        expect(move(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    });

    it("复制出来的区块有自己的编号", () => {
        const row = { _type: "faq", _key: "a", items: [{}] };
        expect(copyOf(row)).toEqual({ ...row, _key: expect.not.stringMatching(/^a$/) });
    });

    it.each(Object.keys(blocks) as BlockName[])("新的「%s」区块能换成页面数据", type => {
        const [block] = toPageBlocks([newBlock(type)], { mediaUrl: key => key });
        expect(block?.type).toBe(type);
    });

    it("没有合作伙伴时，后面的区块不跳号", () => {
        const education = newBlock("education");
        const numbers = (partners: unknown[]) =>
            toPageBlocks([{ ...education, partners }, newBlock("culture")], { mediaUrl: key => key }).map(
                ({ number }) => number
            );
        expect(numbers([{ _key: "p", name: "大学" }])).toEqual([1, 3]);
        expect(numbers([])).toEqual([1, 2]);
    });

    it("列表里用标题认出是哪一项", () => {
        expect(summaryOf({ _key: "x", code: "A", title: "标题\n第二行" })).toBe("标题 第二行");
        expect(summaryOf({ code: "A" })).toBe("A");
        expect(summaryOf({})).toBe("");
    });

    it("接连打字算一步，停一会儿再改算下一步", () => {
        let history: History = { doc: doc(""), past: [], future: [] };
        history = change(history, doc("哇"), "title", 0);
        history = change(history, doc("哇奥"), "title", 300);
        history = change(history, doc("哇奥文化"), "title", 5000);
        history = undo(history);
        expect(history.doc.title).toBe("哇奥");
        history = undo(history);
        expect(history.doc.title).toBe("");
        expect(undo(history).doc.title).toBe("");
        expect(redo(history).doc.title).toBe("哇奥");
    });

    it("撤销之后又改了，就不能再重做", () => {
        const history = undo(change({ doc: doc("a"), past: [], future: [] }, doc("b"), ""));
        expect(change(history, doc("c"), "").future).toEqual([]);
    });
});
