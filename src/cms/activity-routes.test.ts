import { describe, expect, it } from "vitest";
import { adminAction, subjectOf, toolAction } from "./activity-routes";
import { tools } from "./agents/policy";

describe("认出后台做了什么", () => {
    it("正文的保存不在这里记，搜索设置要记", () => {
        expect(adminAction("PUT", "content/pages/1", { data: {} })).toBeNull();
        expect(adminAction("PUT", "content/pages/1", { seo: { title: "x" } })).toEqual({
            action: "seo",
            target: { collection: "pages", entryId: "1" }
        });
    });

    it("导航、分类、跳转、设置、媒体和同事", () => {
        const cases: [string, string, string][] = [
            ["PUT", "menus/primary", "menu"],
            ["POST", "menus/primary/items", "menu"],
            ["DELETE", "taxonomies/category/terms/news", "terms"],
            ["POST", "redirects", "redirect"],
            ["DELETE", "redirects/1", "redirect"],
            ["POST", "settings", "settings"],
            ["DELETE", "media/1", "media-remove"],
            ["PUT", "media/1/replace", "media-replace"],
            ["POST", "auth/invite", "member-invite"],
            ["PUT", "admin/users/1", "member-edit"],
            ["POST", "admin/users/1/disable", "member-disable"]
        ];
        for (const [method, path, action] of cases)
            expect(adminAction(method, path, {})?.action, `${method} ${path}`).toBe(action);
        expect(adminAction("POST", "redirects", { source: "/a", destination: "/b" })?.target.title).toBe("/a → /b");
    });

    it("不改东西的请求不记", () => {
        for (const path of ["redirects/404s", "auth/logout", "content/pages/1/lock", "content/pages/1/preview-url"])
            expect(adminAction("POST", path, {})).toBeNull();
        for (const tool of tools.read) expect(toolAction(tool, {})).toBeNull();
    });

    it("删之前先问名字", () => {
        expect(subjectOf("media/abc")).toEqual({ table: "media", id: "abc" });
        expect(subjectOf("admin/users/u1/disable")).toEqual({ table: "users", id: "u1" });
        expect(subjectOf("menus/primary")).toBeNull();
    });
});
