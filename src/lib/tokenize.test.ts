import { describe, expect, it } from "vitest";
import { tokenize } from "./tokenize";

describe("tokenize", () => {
    it("中文逐字切，句读并到前一个字", () => {
        expect(tokenize("让好故事，走向世界。")).toEqual(["让", "好", "故", "事，", "走", "向", "世", "界。"]);
    });

    it("开引号并到后一个字", () => {
        expect(tokenize("「本份」")).toEqual(["「本", "份」"]);
    });

    it("英文按词切，保留词后的空格", () => {
        expect(tokenize("Let good stories travel.")).toEqual(["Let ", "good ", "stories ", "travel."]);
    });

    it("中英混排", () => {
        expect(tokenize("AI 短剧")).toEqual(["AI ", "短", "剧"]);
    });

    it("片假名的词不从中间断开，太长的才分", () => {
        expect(tokenize("海外のドラマを、")).toEqual(["海", "外", "の", "ドラマ", "を、"]);
        expect(tokenize("「コンテンツ」")).toEqual(["「コンテンツ」"]);
        expect(tokenize("インターナショナル")).toEqual(["インターナショナ", "ル"]);
    });

    it("拼回去与原文一致", () => {
        const text = "用成熟影视工业化与 AIGC 技术，抢占全球微短剧增量市场。";
        expect(tokenize(text).join("")).toBe(text);
    });
});
