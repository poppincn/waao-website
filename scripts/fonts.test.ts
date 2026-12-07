import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { plan } from "./fonts.ts";

const manifest: Record<string, string> = JSON.parse(
    readFileSync(join(import.meta.dirname, "..", "src", "assets", "fonts", "manifest.json"), "utf8")
);

describe("子集字体覆盖了文案里的每个字", () => {
    for (const [name, item] of Object.entries(plan)) {
        it(name, () => {
            const have = new Set(manifest[name] ?? "");
            const missing = [...item.text].filter(char => !have.has(char));
            // 出现新字时运行 pnpm fonts 重新生成
            expect(missing.join(""), "缺字，请运行 pnpm fonts").toBe("");
        });
    }
});
