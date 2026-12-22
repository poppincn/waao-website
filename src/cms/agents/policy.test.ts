import { describe, expect, it } from "vitest";
import { allows, allowsRest, levels, refusal, tools, type EntryState } from "./policy";

const draft: EntryState = { status: "draft", scheduledAt: null };
const live: EntryState = { status: "published", scheduledAt: null };
const scheduled: EntryState = { status: "draft", scheduledAt: "2027-01-01T00:00:00.000Z" };

describe("代理的级别", () => {
    it("级别高的包含级别低的", () => {
        for (const [index, level] of levels.entries())
            for (const lower of levels.slice(0, index + 1))
                for (const tool of tools[lower]) expect(allows(level, tool)).toBe(true);
    });

    it("没列出来的工具，哪个级别都不能用", () => {
        for (const tool of [
            "schema_delete_field",
            "content_permanent_delete",
            "site_export_start",
            "新工具",
            undefined
        ])
            for (const level of levels) expect(refusal(level, tool, {})).toContain("不向代理开放");
    });

    it("只读的代理不能改", () => {
        expect(refusal("read", "content_get", {})).toBeNull();
        expect(refusal("read", "review__search_checks", {})).toBeNull();
        expect(refusal("read", "content_create", {})).toContain("只能读取");
        expect(refusal("read", "review__submit", {})).toContain("只能读取");
    });
});

describe("只能起草的代理", () => {
    const check = (tool: string, args = {}, entry?: EntryState) => refusal("draft", tool, args, entry);

    it("能写新内容，能改草稿和已上线内容的草稿", () => {
        expect(check("content_create", { data: {}, seo: {}, taxonomies: {} })).toBeNull();
        expect(check("content_create", { status: "draft" })).toBeNull();
        expect(check("content_update", { data: {}, taxonomies: {}, status: "draft" }, draft)).toBeNull();
        expect(check("content_update", { data: {}, slug: "x" }, live)).toBeNull();
        expect(check("content_update", { slug: "x" }, live)).toContain("data");
        expect(check("revision_restore", {}, live)).toBeNull();
        expect(check("content_delete", {}, draft)).toBeNull();
        // 查询工具也有叫 status 的参数，那是筛选条件
        expect(check("content_list", { status: "published" })).toBeNull();
        expect(check("review__list", { status: "pending" })).toBeNull();
    });

    it("不能发布，也不能借新建和修改顺带发布", () => {
        expect(check("content_publish")).toContain("review__submit");
        expect(check("content_schedule")).toContain("review__submit");
        expect(check("content_create", { status: "published" })).toContain("review__submit");
        expect(check("content_update", { status: "published" }, draft)).toContain("review__submit");
    });

    it("不能改没有草稿、保存就上线的东西", () => {
        for (const tool of [
            "menu_set_items",
            "settings_update",
            "review__set_crawlers",
            "content_unpublish",
            "taxonomy_update_term"
        ])
            expect(check(tool)).toContain("只能起草");
        for (const key of ["taxonomies", "seo", "bylines", "publishedAt"])
            expect(check("content_update", { data: {}, [key]: {} }, live)).toContain(key);
        expect(check("content_update", { status: "draft" }, live)).toContain("消失");
        expect(check("content_delete", {}, live)).toContain("消失");
    });

    it("定时发布的内容不能再改，否则会跟着上线", () => {
        for (const tool of ["content_update", "content_discard_draft", "content_delete", "revision_restore"])
            expect(check(tool, {}, scheduled)).toContain("定时");
    });

    it("查不到的内容不放行", () => {
        expect(check("content_update", { data: {} })).toContain("没有找到");
    });
});

it("可直接发布的代理能发布，不受草稿的限制", () => {
    expect(refusal("publish", "content_publish", {})).toBeNull();
    expect(refusal("publish", "content_update", { status: "published", seo: {} })).toBeNull();
});

describe("代理令牌调后台接口", () => {
    it("只能读内容和上传文件", () => {
        expect(allowsRest("read", "GET", "/_emdash/api/content/pages")).toBe(true);
        expect(allowsRest("draft", "POST", "/_emdash/api/media/upload-url")).toBe(true);
        expect(allowsRest("draft", "POST", "/_emdash/api/media/01ABC/confirm")).toBe(true);
        expect(allowsRest("read", "POST", "/_emdash/api/media")).toBe(false);
    });

    it("其余都不行，可直接发布的代理也一样", () => {
        for (const [method, path] of [
            ["POST", "/_emdash/api/content/pages/01ABC/publish"],
            ["PUT", "/_emdash/api/content/pages/01ABC"],
            ["POST", "/_emdash/api/plugins/review/agents/level"],
            ["POST", "/_emdash/api/mcp/"],
            ["GET", "/_emdash/api/admin/users"],
            ["GET", "/_emdash/api/contentious"],
            ["DELETE", "/_emdash/api/media/01ABC"]
        ] as const)
            expect(allowsRest("publish", method, path)).toBe(false);
    });
});
