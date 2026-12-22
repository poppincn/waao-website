import { afterEach, expect, test, vi } from "vitest";
import type { Submission } from "../review/submissions";
import { keyOf, reviewCard, send, toMessage } from "./wecom";

const key = "693a91f6-7a3c-4bc4-97a0-0ec2b1fa5aaa";
const address = `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=${key}`;

const submission = (over: Partial<Submission> = {}): Submission => ({
    batch: "b",
    note: "收藏数改成 700 万",
    collection: "pages",
    entryId: "1",
    locale: "zh-Hans",
    title: "首页",
    revision: null,
    by: { id: "u", name: "林编辑" },
    agent: null,
    createdAt: "",
    status: "pending",
    decision: null,
    ...over
});

afterEach(() => vi.unstubAllGlobals());

test("只认企业微信的地址", () => {
    expect(keyOf(address)).toBe(key);
    expect(keyOf(`https://example.com/cgi-bin/webhook/send?key=${key}`)).toBeNull();
    expect(keyOf("https://qyapi.weixin.qq.com/cgi-bin/webhook/send")).toBeNull();
    expect(keyOf(key)).toBeNull();
});

test("卡片写明谁提交、改了哪几篇，点开是审核页", () => {
    const card = reviewCard([submission(), submission({ locale: "en", title: "Home" })], "https://site/review");
    expect(card).toMatchObject({
        title: "2 篇改动等待审核",
        from: "林编辑 提交",
        rows: [
            { name: "简体", value: "首页" },
            { name: "英文", value: "Home" }
        ]
    });
    expect(toMessage(card, "官网").template_card).toMatchObject({
        quote_area: { quote_text: "收藏数改成 700 万" },
        card_action: { type: 1, url: "https://site/review" }
    });
});

test("代理提交的写明是谁授权的，超过六篇时合并成一行", () => {
    const batch = Array.from({ length: 8 }, (_, index) =>
        submission({ agent: { id: "a", name: "Claude" }, title: `第 ${index + 1} 篇` })
    );
    const { from, rows } = reviewCard(batch, "");
    expect(from).toBe("Claude，由 林编辑 授权");
    expect(rows).toHaveLength(6);
    expect(rows.at(-1)).toEqual({ name: "其他", value: "还有 3 篇" });
});

test("企业微信出错时也返回 200，要看 errcode", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ errcode: 93000, errmsg: "invalid webhook url" }));
    await expect(send(key, {})).rejects.toMatchObject({ reason: "wecom-gone" });
    vi.stubGlobal("fetch", async () => Response.json({ errcode: 0, errmsg: "ok" }));
    await expect(send(key, {})).resolves.toBeUndefined();
});
