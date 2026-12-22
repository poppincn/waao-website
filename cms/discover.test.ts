import { describe, expect, it } from "vitest";
import { type PageBlock } from "../src/cms/blocks.ts";
import { groupTranslations, type Listed } from "../src/cms/content.ts";
import { inheritContact, toPageBlocks } from "../src/cms/page-blocks.ts";
import { pagePath } from "../src/cms/paths.ts";
import { check, missingLocales, width } from "../src/cms/discover/checks.ts";
import { agents, robotsTxt } from "../src/cms/discover/crawlers.ts";
import { llmsTxt } from "../src/cms/discover/llms.ts";
import { structuredPage } from "../src/cms/structured.ts";
import { locales } from "../src/i18n/locales.ts";
import { content, pages } from "./content.ts";

// 拿初始内容当样本：它就是网站上真实的页面，也正好有几项还没填
const context = { mediaUrl: (key: string) => key };
const listed = [...content.content.pages, ...pages.content.pages].map(({ id, locale, slug, data }): Listed => {
    const { title, description } = data;
    return {
        collection: "pages",
        id,
        group: slug,
        locale,
        path: pagePath(locale, slug),
        title,
        head: { title, description, image: null, noindex: false },
        blocks: toPageBlocks(
            JSON.parse(JSON.stringify(data.blocks), (_, value) =>
                value?.$media ? { src: value.$media.file, alt: value.$media.alt, width: 1, height: 1 } : value
            ),
            context
        ),
        content: [],
        updatedAt: "2026-12-22T00:00:00.000Z"
    };
});
const pageAt = (path: string) => listed.find(item => item.path === path)!;

type Node = Record<string, never>;
function graphOf(path: string): Node[] {
    const { locale, title, head, blocks, updatedAt } = pageAt(path);
    const page = { title, head, blocks, parents: [], updatedAt: new Date(updatedAt) };
    // 写进页面时走的也是 JSON，没有值的项目在这一步去掉
    return JSON.parse(JSON.stringify(structuredPage(locale, path, page)))["@graph"];
}
const nodeOf = (path: string, type: string) => graphOf(path).find(node => node["@type"] === type);

describe("robots.txt", () => {
    it("默认谁都不拦，后台不让抓，后台里的图片除外", () => {
        expect(robotsTxt([], "https://example.com")).toBe(
            "User-agent: *\nAllow: /\nDisallow: /_emdash/\nAllow: /_emdash/api/media/file/\n\nSitemap: https://example.com/sitemap.xml\n"
        );
    });

    it("只拦选中的爬虫", () => {
        const text = robotsTxt(["GPTBot", "CCBot"], "https://example.com");
        expect(text).toContain("User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n");
        for (const agent of agents.filter(name => name !== "GPTBot" && name !== "CCBot"))
            expect(text).not.toContain(agent);
    });
});

describe("逐页检查", () => {
    const base = { title: "标题", description: "描述", noindex: false, blocks: [] as PageBlock[], content: [] };

    it("都写好了就没有问题", () => expect(check(base)).toEqual([]));

    it("汉字按两个字符算", () => expect(width("AI 短剧")).toBe(7));

    it("报出不收录、没有描述和过长的标题", () => {
        expect(check({ ...base, title: "长".repeat(31), description: " ", noindex: true })).toEqual([
            { kind: "noindex" },
            { kind: "description-missing" },
            { kind: "title-long", width: 62, limit: 60 }
        ]);
    });

    it("报出名称写好了、内容还空着的项目", () => {
        const unfilled = (path: string) =>
            check({ ...base, blocks: pageAt(path).blocks }).find(({ kind }) => kind === "unfilled");
        expect(unfilled("/works/rosa-and-tigris")).toEqual({
            kind: "unfilled",
            items: ["集数与时长", "上线平台", "上线时间"]
        });
        expect(unfilled("/about")).toEqual({ kind: "unfilled", items: ["成立时间", "团队规模", "办公地址"] });
        expect(unfilled("/faq")).toEqual({ kind: "unfilled", items: ["Waao Studio 对外开放吗？怎么收费？"] });
        expect(unfilled("/works")).toBeUndefined();
    });

    it("同一张图片只算一次，没有选图的不算", () => {
        const [block] = pageAt("/works/rosa-and-tigris").blocks;
        const picture = { src: "a.webp", alt: "", width: 1, height: 1 };
        const data = { ...block.data, pictures: [picture, picture] };
        expect(check({ ...base, blocks: [{ ...block, data } as PageBlock] })[0]).toEqual({ kind: "alt", count: 1 });
    });

    it("旁边有名称的图片不用替代文字，单独放的要", () => {
        const picture = { src: "a.webp", alt: "", width: 1, height: 1 };
        const [works] = pageAt("/works").blocks;
        expect(check({ ...base, blocks: [works] })).toEqual([]);
        const [profile] = pageAt("/about").blocks;
        const blocks = [{ ...profile, data: { ...profile.data, facts: [], picture } } as PageBlock];
        expect(check({ ...base, blocks })).toEqual([{ kind: "alt", count: 1 }]);
    });

    it("文章正文里的图片也看", () => {
        const content = [
            { _type: "image", _key: "a", alt: "" },
            { _type: "image", _key: "b", alt: "说明" },
            { _type: "image", _key: "d", asset: { alt: "媒体库里写的说明" } },
            { _type: "block", _key: "c", children: [] }
        ];
        expect(check({ ...base, content })).toEqual([{ kind: "alt", count: 1 }]);
    });

    it("报出缺的语言", () => expect(missingLocales(["zh-Hans", "en"])).toEqual(["zh-Hant", "ja"]));
});

describe("沿用首页的联系方式", () => {
    const front = pageAt("/").blocks;
    const home = front.find(({ type }) => type === "contact")!;

    it("留空的用首页的，填了的用自己的", () => {
        const [blank] = pageAt("/about").blocks.filter(({ type }) => type === "contact");
        expect(inheritContact([blank], front)[0].data).toEqual(home.data);
        const own = { ...blank, data: { ...blank.data, email: "a@example.com" } } as PageBlock;
        expect(inheritContact([own], front)[0].data).toEqual({ ...home.data, email: "a@example.com" });
    });
});

describe("结构化数据", () => {
    it("每一页都有公司、网站和页面自己，首页之外还有面包屑", () => {
        for (const { path, locale } of listed) {
            const types = graphOf(path).map(node => node["@type"]);
            expect(types, path).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
            expect(types.includes("BreadcrumbList" as never), path).toBe(path !== pagePath(locale, "home"));
        }
    });

    it("常见问题只列写了回答的", () => {
        const { mainEntity } = nodeOf("/faq", "FAQPage")!;
        const names = (mainEntity as { name: string }[]).map(({ name }) => name);
        expect(names).toHaveLength(10);
        expect(names).not.toContain("Waao Studio 对外开放吗？怎么收费？");
    });

    it("作品页列出作品，单部作品写成剧集", () => {
        const works = nodeOf("/en/works", "CollectionPage")!.mainEntity as { itemListElement: Node[] };
        expect(works.itemListElement).toHaveLength(14);
        expect(works.itemListElement[0]).toMatchObject({ name: "Rosa & Tigris", position: 1 });
        expect(works.itemListElement[1]).not.toHaveProperty("url");
        expect(nodeOf("/works/rosa-and-tigris", "WebPage")!.mainEntity).toMatchObject({
            "@type": "TVSeries",
            name: "Rosa & Tigris"
        });
    });
});

describe("llms.txt", () => {
    it("按语言列出全部页面", () => {
        const text = llmsTxt(listed, "https://example.com");
        for (const { path } of listed) expect(text).toContain(`](https://example.com${path})`);
        expect(text.match(/^## /gm)).toHaveLength(locales.length);
        expect(text.startsWith("# ")).toBe(true);
    });
});

it("几种语言归到同一组", () => {
    const groups = groupTranslations(listed);
    expect(groups).toHaveLength(5);
    for (const group of groups) expect(group.map(({ locale }) => locale)).toEqual([...locales]);
});
