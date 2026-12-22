// 测试用的假出圈账号：公布元数据与公钥，按授权码签发 ID 令牌
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from "jose";

export async function fakePoppin(port = 0) {
    const clientId = "waao-website-test";
    // 特意带上要做表单编码的字符
    const clientSecret = "test secret:+/=&";
    const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
    const jwk = { ...(await exportJWK(publicKey)), kid: "test", use: "sig", alg: "RS256" };
    const disabled = new Set<string>();
    const grants = new Map<string, { query: URLSearchParams; claims: JWTPayload }>();

    const sign = (claims: JWTPayload, header: Record<string, string> = {}) =>
        new SignJWT(claims)
            .setProtectedHeader({ alg: "RS256", kid: "test", ...header })
            .setIssuedAt()
            .sign(privateKey);

    const server = createServer(async (request, response) => {
        const url = new URL(request.url!, "http://test");
        const reply = (status: number, body: unknown) =>
            response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
        if (url.pathname === "/.well-known/openid-configuration")
            return reply(200, {
                issuer,
                authorization_endpoint: `${issuer}/oauth/authorize`,
                token_endpoint: `${issuer}/oauth/token`,
                jwks_uri: `${issuer}/jwks`
            });
        if (url.pathname === "/jwks") return reply(200, { keys: [jwk] });
        const account = /^\/api\/product\/accounts\/(.+)$/.exec(url.pathname)?.[1];
        if (account === "missing") return reply(404, { code: "account_not_found" });
        if (account) return reply(200, { id: account, disabled: disabled.has(account) });
        if (url.pathname !== "/oauth/token") return reply(404, {});

        let raw = "";
        for await (const chunk of request) raw += chunk;
        const form = new URLSearchParams(raw);
        const [id, secret] = Buffer.from(request.headers.authorization?.slice(6) ?? "", "base64")
            .toString()
            .split(":")
            .map(part => new URLSearchParams(`v=${part}`).get("v"));
        if (id !== clientId || secret !== clientSecret) return reply(401, { error: "invalid_client" });
        const code = form.get("code") ?? "";
        const grant = grants.get(code);
        // 授权码只能用一次
        grants.delete(code);
        const challenge = createHash("sha256")
            .update(form.get("code_verifier") ?? "")
            .digest("base64url");
        if (
            !grant ||
            form.get("redirect_uri") !== grant.query.get("redirect_uri") ||
            challenge !== grant.query.get("code_challenge")
        )
            return reply(400, { error: "invalid_grant" });
        const now = Math.floor(Date.now() / 1000);
        const claims = { iss: issuer, aud: clientId, exp: now + 300, nonce: grant.query.get("nonce"), ...grant.claims };
        reply(200, { access_token: "unused", token_type: "bearer", id_token: await sign(claims) });
    });
    await new Promise<void>(resolve => server.listen(port, "127.0.0.1", resolve));
    const issuer = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    return {
        config: { issuer, clientId, clientSecret },
        /** 用户在出圈账号登录并同意：按跳转地址发授权码，返回浏览器要回到的地址 */
        approve(authorizeUrl: string, claims: JWTPayload) {
            const { searchParams: query } = new URL(authorizeUrl);
            const code = randomUUID();
            grants.set(code, { query, claims });
            const callback = new URL(query.get("redirect_uri")!);
            callback.searchParams.set("code", code);
            callback.searchParams.set("state", query.get("state")!);
            return callback;
        },
        /** 出圈账号推来的登出与账号通知 */
        push: (typ: string, event: string, claims: JWTPayload) =>
            sign({ iss: issuer, aud: clientId, jti: randomUUID(), events: { [event]: {} }, ...claims }, { typ }),
        disabled,
        close: () => new Promise(resolve => server.close(resolve))
    };
}
