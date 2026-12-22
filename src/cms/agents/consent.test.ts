import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { en, zh } from "./consent";

// 授权页靠替换 EmDash 写死的文字来翻译。升级后原文变了，页面会悄悄变回英文，所以对着它的源码查一遍
const source = readFileSync(
    fileURLToPath(new URL("../../../node_modules/emdash/src/astro/routes/api/oauth/authorize.ts", import.meta.url)),
    "utf8"
);

describe("授权页的文字", () => {
    it.each([...zh.replace, ...en.replace].map(([from]) => from))("EmDash 里还有「%s」", from => {
        expect(source).toContain(from);
    });
    it("权限清单、代理名称和样式的位置没变", () => {
        expect(source).toMatch(/<ul>\$\{scopeList\}<\/ul>/);
        expect(source).toContain('<p class="client-id">');
        expect(source).toContain("<style>");
    });
});
