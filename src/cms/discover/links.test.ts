import { describe, expect, it } from "vitest";
import { brokenLinks, linksOf } from "./links";

const known = {
    paths: new Set(["/", "/works", "/en/", "/articles/首映"]),
    redirects: new Map([["/about", "/company"]]),
    site: "https://www.waao.com.cn"
};

describe("内容里的链接", () => {
    it("区块和正文里的都找得到，同一个只算一次", () => {
        const blocks = [{ key: "a", type: "works", number: 1, data: { posters: [{ href: "/works" }, { href: "" }] } }];
        const content = [
            { _type: "block", _key: "b", markDefs: [{ _type: "link", _key: "c", href: "/works" }] },
            { _type: "block", _key: "d", markDefs: [{ _type: "link", _key: "e", href: "https://example.com" }] }
        ];
        expect(linksOf(blocks as never, content as never)).toEqual(["/works", "https://example.com"]);
    });

    it("只查本站的，锚点和参数不影响", () => {
        const links = ["/works#top", "/en/?a=1", "https://example.com/x", "mailto:a@b.cn", "#works", "/articles/首映"];
        expect(brokenLinks(links, known)).toEqual({ broken: [], moved: [] });
    });

    it("写成完整网址的本站链接也查", () => {
        expect(brokenLinks(["https://www.waao.com.cn/nope"], known).broken).toEqual(["https://www.waao.com.cn/nope"]);
    });

    it("分开列出打不开的和已经换了地址的", () => {
        expect(brokenLinks(["/about", "/jobs"], known)).toEqual({
            broken: ["/jobs"],
            moved: [{ from: "/about", to: "/company" }]
        });
    });

    it("媒体文件、站点地图和分类页不算打不开", () => {
        const links = ["/_emdash/api/media/file/a.pdf", "/sitemap.xml", "/en/articles/category/news"];
        expect(brokenLinks(links, known).broken).toEqual([]);
    });
});
