import { readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import type { Refusal } from "./refusal";
import { baiduAccessOf, indexNowKey, siteHost, tellBaidu, tellIndexNow, untold, type Address } from "./search-engines";

const site = "https://www.example.com";
const page = (path: string, version: string, locale: Address["locale"] = "zh-Hans"): Address => ({
    path,
    version,
    locale
});

/** 假的对方：记下收到的请求，按次序回答 */
function answers(...replies: [status: number, body: unknown][]) {
    const calls: { url: string; body: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
        calls.push({ url, body: init.body });
        const [status, body] = replies[Math.min(calls.length, replies.length) - 1]!;
        return Response.json(body, { status });
    });
    return calls;
}

afterEach(() => vi.unstubAllGlobals());

test("IndexNow：新的、改过的、已经打不开的都要告诉", () => {
    const now = [page("/", "2"), page("/about", "1"), page("/en/", "1", "en")];
    expect(untold("indexnow", now, { "/": "1", "/about": "1", "/old": "1" })).toEqual(["/", "/en/", "/old"]);
});

test("百度：只推没推过的中文地址", () => {
    const now = [page("/", "2"), page("/works", "1"), page("/zh-Hant/", "1", "zh-Hant"), page("/en/", "1", "en")];
    expect(untold("baidu", now, { "/": "1", "/old": "1" })).toEqual(["/works", "/zh-Hant/"]);
});

test("网站根目录里有 IndexNow 要核对的密钥文件", () => {
    expect(readFileSync(`public/${indexNowKey}.txt`, "utf8")).toBe(indexNowKey);
});

/** 推到底，返回收下的和出错的原因 */
async function push(batches: AsyncGenerator<string[]>) {
    const accepted: string[] = [];
    try {
        for await (const batch of batches) accepted.push(...batch);
    } catch (error) {
        return { accepted, reason: (error as Refusal).reason };
    }
    return { accepted };
}

test("IndexNow 的请求带上网站、密钥和完整地址", async () => {
    const calls = answers([202, null]);
    expect(await push(tellIndexNow(site, ["/", "/作品"]))).toEqual({ accepted: ["/", "/作品"] });
    expect(JSON.parse(calls[0]!.body)).toEqual({
        host: "www.example.com",
        key: indexNowKey,
        urlList: [`${site}/`, `${site}/%E4%BD%9C%E5%93%81`]
    });
    answers([403, {}]);
    expect(await push(tellIndexNow(site, ["/"]))).toEqual({ accepted: [], reason: "indexnow-key" });
});

test("百度的接口调用地址", () => {
    const token = "Abcdefgh12345678";
    expect(baiduAccessOf(`http://data.zz.baidu.com/urls?site=${site}&token=${token}`)).toEqual({ site, token });
    expect(baiduAccessOf(`http://example.com/urls?site=${site}&token=${token}`)).toBeNull();
    expect(baiduAccessOf(`http://data.zz.baidu.com/urls?site=a%26b&token=${token}`)).toBeNull();
    expect(baiduAccessOf(token)).toBeNull();
    expect([siteHost(`${site}/`), siteHost("www.example.com")]).toEqual(["www.example.com", "www.example.com"]);
});

const access = { site, token: "t" };

test("百度：先推一个问清名额，再按名额推，剩下的不算", async () => {
    const calls = answers([200, { success: 1, remain: 2 }], [200, { success: 2, remain: 0 }]);
    expect(await push(tellBaidu(access, site, ["/a", "/b", "/c", "/d"]))).toEqual({ accepted: ["/a", "/b", "/c"] });
    expect(calls.map(({ body }) => body)).toEqual([`${site}/a`, `${site}/b\n${site}/c`]);
    answers([400, { error: 400, message: "over quota" }]);
    expect(await push(tellBaidu(access, site, ["/a"]))).toEqual({ accepted: [] });
});

test("百度：中途出错时，已经收下的要算上", async () => {
    answers([200, { success: 1, remain: 5 }], [500, { error: 500, message: "internal error, please try later" }]);
    expect(await push(tellBaidu(access, site, ["/a", "/b"]))).toEqual({ accepted: ["/a"], reason: "refused" });
    answers([401, { error: 401, message: "token is not valid" }]);
    expect(await push(tellBaidu(access, site, ["/a"]))).toEqual({ accepted: [], reason: "baidu-token" });
});
