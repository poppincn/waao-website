import { describe, expect, it } from "vitest";
import type { EntryState } from "../agents/policy";
import { editOf, memberRefusal } from "./member-policy";

const draft: EntryState = { status: "draft", scheduledAt: null };
const live: EntryState = { status: "published", scheduledAt: null };
const scheduled: EntryState = { status: "published", scheduledAt: "2027-01-01T00:00:00.000Z" };

describe("改动要先审核的同事", () => {
    it("能写新内容、改草稿、传图和提交", () => {
        const allowed: [string, string, Record<string, unknown>, EntryState?][] = [
            ["POST", "content/posts", { data: {} }],
            ["POST", "content/posts", { data: {}, status: "draft" }],
            ["PUT", "content/pages/1", { data: {}, slug: "x", skipRevision: true }, live],
            ["PUT", "content/posts/1", { seo: {}, bylines: [] }, draft],
            ["DELETE", "content/posts/1", {}, draft],
            ["POST", "content/pages/1/discard-draft", {}, live],
            ["POST", "content/pages/1/preview-url", {}],
            ["POST", "content/pages/1/lock", {}],
            ["DELETE", "content/pages/1/lock", {}],
            ["POST", "content/pages/1/threads", {}],
            ["POST", "revisions/1/restore", {}, live],
            ["POST", "media", {}],
            ["POST", "media/upload-url", {}],
            ["PUT", "media/1", { alt: "" }],
            ["POST", "plugins/review/submit", {}],
            ["POST", "auth/logout", {}]
        ];
        for (const [method, path, body, state] of allowed)
            expect(memberRefusal(method, path, body, state), `${method} ${path}`).toBeNull();
    });

    it("不能发布，也不能借保存顺带发布", () => {
        for (const path of ["content/pages/1/publish", "content/pages/1/schedule"])
            expect(memberRefusal("POST", path, {})).toContain("提交");
        expect(memberRefusal("POST", "content/posts", { status: "published" })).toContain("草稿");
        expect(memberRefusal("PUT", "content/posts/1", { status: "published" }, draft)).toContain("草稿");
    });

    it("保存就会上线的都拦下", () => {
        for (const [method, path] of [
            ["POST", "content/pages/1/unpublish"],
            ["DELETE", "content/pages/1/permanent"],
            ["DELETE", "content/pages/1/schedule"],
            ["PUT", "menus/primary"],
            ["POST", "menus/primary/items"],
            ["POST", "settings"],
            ["PUT", "taxonomies/category/terms/news"],
            ["POST", "redirects"],
            ["DELETE", "media/1"],
            ["PUT", "media/1/replace"],
            ["PUT", "admin/users/1"],
            ["POST", "以后新增的接口"]
        ])
            expect(memberRefusal(method!, path!, {}), `${method} ${path}`).toContain("同事");
        for (const key of ["seo", "bylines", "publishedAt"])
            expect(memberRefusal("PUT", "content/pages/1", { [key]: {} }, live)).toContain("没有草稿");
        expect(memberRefusal("POST", "content/posts/1/terms/category", {}, live)).toContain("分类");
        expect(memberRefusal("PUT", "content/pages/1", { status: "draft" }, live)).toContain("消失");
        expect(memberRefusal("DELETE", "content/pages/1", {}, live)).toContain("消失");
    });

    it("定时发布的、查不到的不放行", () => {
        expect(memberRefusal("PUT", "content/pages/1", { data: {} }, scheduled)).toContain("定时");
        expect(memberRefusal("POST", "revisions/1/restore", {}, scheduled)).toContain("定时");
        expect(memberRefusal("PUT", "content/pages/1", { data: {} })).toContain("没有找到");
    });

    it("认得出改的是哪一篇", () => {
        expect(editOf("PUT", "content/pages/abc")?.args).toEqual({ collection: "pages", id: "abc" });
        expect(editOf("POST", "revisions/r1/restore")?.args).toEqual({ revisionId: "r1" });
        expect(editOf("POST", "content/pages")).toBeNull();
        expect(editOf("GET", "content/pages/abc")).toBeNull();
    });
});
