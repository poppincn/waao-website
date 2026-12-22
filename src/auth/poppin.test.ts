// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fakePoppin } from "./fake-poppin";
import { backTo } from "./flow";
import { finishLogin, PoppinError, startLogin } from "./poppin";

const redirectUri = "https://site.test/_emdash/api/auth/poppin/callback";
const member = { sub: "account-1", name: "测试", phone_number: "+8613800000000", phone_number_verified: true };
let poppin: Awaited<ReturnType<typeof fakePoppin>>;

beforeAll(async () => {
    poppin = await fakePoppin();
});
afterAll(() => poppin.close());

async function login(claims: Record<string, unknown> = member) {
    const { url, pending } = await startLogin(poppin.config, redirectUri);
    const code = poppin.approve(url, claims).searchParams.get("code")!;
    return { pending, finish: () => finishLogin(poppin.config, redirectUri, code, pending) };
}

describe("出圈账号登录", () => {
    it("确认是谁：账号号、名字与核实过的手机号", async () => {
        const { finish } = await login();
        expect(await finish()).toEqual({ accountId: "account-1", name: "测试", phone: "+8613800000000" });
    });

    it("没核实过的手机号不算数", async () => {
        const { finish } = await login({ ...member, phone_number_verified: false });
        expect((await finish()).phone).toBeNull();
    });

    it("授权码用过一次就作废", async () => {
        const { finish } = await login();
        await finish();
        await expect(finish()).rejects.toThrow(PoppinError);
    });

    it("PKCE 对不上时拒绝", async () => {
        const { finish, pending } = await login();
        pending.verifier = "another";
        await expect(finish()).rejects.toThrow(PoppinError);
    });

    it.each([
        ["别的登录的 nonce", { nonce: "another" }],
        ["发给别的产品的令牌", { aud: "popup" }],
        ["授权给别的产品的令牌", { azp: "popup" }],
        ["别的签发方", { iss: "https://evil.test" }],
        ["过期的令牌", { exp: Math.floor(Date.now() / 1000) - 60 }]
    ])("拒绝%s", async (_, claims) => {
        const { finish } = await login({ ...member, ...claims });
        await expect(finish()).rejects.toThrow(PoppinError);
    });
});

describe("登录后回到哪一页", () => {
    it("只回本站后台和授权页", () => {
        expect(backTo("/_emdash/admin/content/posts?locale=en")).toBe("/_emdash/admin/content/posts?locale=en");
        expect(backTo("/_emdash/oauth/authorize?client_id=a%20b")).toBe("/_emdash/oauth/authorize?client_id=a%20b");
        for (const value of [
            null,
            "https://evil.example/_emdash/admin",
            "//evil.example/_emdash/admin",
            "/\\evil.example/_emdash/admin",
            "/_emdash/admin/../../articles",
            "/_emdash/administrator",
            "/_emdash/api/auth/logout",
            `/_emdash/admin?${"x".repeat(2000)}`
        ])
            expect(backTo(value), String(value).slice(0, 60)).toBeUndefined();
    });
});
