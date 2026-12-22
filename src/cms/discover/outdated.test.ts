import { describe, expect, it } from "vitest";
import { sameWording, wording } from "./outdated";

const page = {
    title: "关于我们",
    _slug: "about",
    blocks: [
        {
            _type: "profile",
            _key: "a1",
            title: "哇奥",
            photo: { src: "/a.jpg", alt: "合影", meta: { storageKey: "k" } }
        }
    ]
};

describe("译文有没有跟上", () => {
    it("只看要翻译的文字，图片的替代文字也算", () => {
        expect(wording(page)).toEqual(["合影", "哇奥", "关于我们"]);
    });

    it("换图、换地址不算，字段顺序不影响", () => {
        const { title, blocks } = page;
        const next = { blocks: [{ ...blocks[0], photo: { ...blocks[0]!.photo, src: "/b.jpg" } }], title, _slug: "us" };
        expect(sameWording(JSON.stringify(page), JSON.stringify(next))).toBe(true);
    });

    it("改了一个字就算", () => {
        expect(sameWording(JSON.stringify(page), JSON.stringify({ ...page, title: "公司介绍" }))).toBe(false);
    });
});
