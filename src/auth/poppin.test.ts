// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fakePoppin } from "./fake-poppin";
import { backTo } from "./flow";
import { finishLogin, isAccountActive, PoppinError, startLogin, verifyAccountEvent, verifyLogout } from "./poppin";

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
        expect(await finish()).toEqual({
            accountId: "account-1",
            name: "测试",
            phone: "+8613800000000",
            sessionId: null
        });
        expect((await (await login({ ...member, sid: "s1" })).finish()).sessionId).toBe("s1");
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

describe("出圈账号推来的通知", () => {
    const logout = "http://schemas.openid.net/event/backchannel-logout";
    const changed = "urn:poppin:event:account-changed";

    it("认得出结束哪次登录、谁的账号变了", async () => {
        const token = await poppin.push("logout+jwt", logout, { sub: "account-1", sid: "s1" });
        expect(await verifyLogout(poppin.config, token)).toEqual({ accountId: "account-1", sessionId: "s1" });
        const event = await poppin.push("secevent+jwt", changed, { sub: "account-1" });
        expect(await verifyAccountEvent(poppin.config, event)).toEqual({ accountId: "account-1", deleted: false });
        const gone = await poppin.push("secevent+jwt", "urn:poppin:event:account-deleted", { sub: "account-1" });
        expect((await verifyAccountEvent(poppin.config, gone)).deleted).toBe(true);
    });

    it.each([
        ["类型不对", "JWT", logout, { sub: "account-1" }],
        ["事件不对", "logout+jwt", changed, { sub: "account-1" }],
        ["没说是谁", "logout+jwt", logout, {}],
        ["带了 nonce，可能是拿 ID 令牌冒充的", "logout+jwt", logout, { sub: "account-1", nonce: "x" }],
        ["发给别的产品", "logout+jwt", logout, { sub: "account-1", aud: "popup" }]
    ])("拒绝：%s", async (_, typ, event, claims) => {
        const token = await poppin.push(typ, event, claims);
        await expect(verifyLogout(poppin.config, token)).rejects.toThrow(PoppinError);
    });

    it("停用和注销的账号不能再用", async () => {
        expect(await isAccountActive(poppin.config, "account-1")).toBe(true);
        poppin.disabled.add("account-1");
        expect(await isAccountActive(poppin.config, "account-1")).toBe(false);
        poppin.disabled.clear();
        expect(await isAccountActive(poppin.config, "missing")).toBe(false);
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
