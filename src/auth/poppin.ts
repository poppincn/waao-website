// 出圈账号（account.poppin.cn）的 OpenID Connect 客户端：授权码加 PKCE，只用 ID 令牌确认是谁，不留任何令牌。
// 客户端号与密钥只从环境变量读，不进日志与构建产物。
import { createRemoteJWKSet, customFetch, jwtVerify, type JWTPayload } from "jose";

/** 回答不可信：令牌、授权码或声明不对。原因只进日志 */
export class PoppinError extends Error {}

export interface PoppinIdentity {
    accountId: string;
    name: string;
    // 出圈账号核实过的手机号，E.164 格式
    phone: string | null;
}

interface Metadata {
    issuer: string;
    authorization_endpoint: string;
    token_endpoint: string;
    jwks_uri: string;
}

interface Config {
    issuer: string;
    clientId: string;
    clientSecret: string;
}

const timeout = 10_000;
export const callbackPath = "/_emdash/api/auth/poppin/callback";

export function poppinConfig(): Config | null {
    const { POPPIN_ISSUER, POPPIN_CLIENT_ID, POPPIN_CLIENT_SECRET } = process.env;
    if (!POPPIN_ISSUER || !POPPIN_CLIENT_ID || !POPPIN_CLIENT_SECRET) return null;
    return {
        issuer: POPPIN_ISSUER.replace(/\/$/, ""),
        clientId: POPPIN_CLIENT_ID,
        clientSecret: POPPIN_CLIENT_SECRET
    };
}

const get = (url: string, init: RequestInit = {}) =>
    fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(timeout) });

const discovered = new Map<string, Promise<{ metadata: Metadata; keys: ReturnType<typeof createRemoteJWKSet> }>>();

function discover({ issuer }: Config) {
    let found = discovered.get(issuer);
    if (!found) {
        found = (async () => {
            const response = await get(`${issuer}/.well-known/openid-configuration`);
            if (!response.ok) throw new PoppinError(`取不到出圈账号的元数据（${response.status}）`);
            const metadata = (await response.json()) as Metadata;
            // 防止被引到另一个授权服务器
            if (metadata.issuer !== issuer) throw new PoppinError("出圈账号的签发方与配置不一致");
            const keys = createRemoteJWKSet(new URL(metadata.jwks_uri), {
                timeoutDuration: timeout,
                [customFetch]: (url, init) => fetch(url, init)
            });
            return { metadata, keys };
        })();
        discovered.set(issuer, found);
        // 失败的不留着，下次登录重新取
        found.catch(() => discovered.delete(issuer));
    }
    return found;
}

const random = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");

export interface PendingLogin {
    state: string;
    nonce: string;
    verifier: string;
}

export async function startLogin(config: Config, redirectUri: string): Promise<{ url: string; pending: PendingLogin }> {
    const { metadata } = await discover(config);
    const pending = { state: random(), nonce: random(), verifier: random() };
    const challenge = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pending.verifier));
    const url = new URL(metadata.authorization_endpoint);
    const query = {
        response_type: "code",
        client_id: config.clientId,
        redirect_uri: redirectUri,
        scope: "openid profile phone",
        state: pending.state,
        nonce: pending.nonce,
        code_challenge: Buffer.from(challenge).toString("base64url"),
        code_challenge_method: "S256"
    };
    for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
    return { url: url.href, pending };
}

// RFC 6749 第 2.3.1 节：客户端号与密钥先做表单编码，再拼进 HTTP Basic
const formEncode = (value: string) => new URLSearchParams({ v: value }).toString().slice(2);

export async function finishLogin(
    config: Config,
    redirectUri: string,
    code: string,
    { nonce, verifier }: PendingLogin
): Promise<PoppinIdentity> {
    const { metadata, keys } = await discover(config);
    const basic = Buffer.from(`${formEncode(config.clientId)}:${formEncode(config.clientSecret)}`).toString("base64");
    const response = await get(metadata.token_endpoint, {
        method: "POST",
        headers: { authorization: `Basic ${basic}`, accept: "application/json" },
        body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            redirect_uri: redirectUri,
            code_verifier: verifier
        })
    });
    const body = (await response.json().catch(() => null)) as { id_token?: unknown; error?: unknown } | null;
    if (!response.ok || typeof body?.id_token !== "string")
        throw new PoppinError(`出圈账号拒绝换令牌（${response.status} ${String(body?.error ?? "")}）`);

    let claims: JWTPayload;
    try {
        ({ payload: claims } = await jwtVerify(body.id_token, keys, {
            issuer: config.issuer,
            audience: config.clientId,
            // 写死算法：伪造方不能换成 none 或对称算法
            algorithms: ["RS256"],
            clockTolerance: 30,
            requiredClaims: ["sub", "exp"]
        }));
    } catch (error) {
        throw new PoppinError("ID 令牌验不过", { cause: error });
    }
    if (claims.nonce !== nonce) throw new PoppinError("nonce 对不上");
    if (claims.azp !== undefined && claims.azp !== config.clientId) throw new PoppinError("令牌不是发给本站的");
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    return {
        accountId: claims.sub!,
        name: text(claims.name) || text(claims.nickname),
        phone: claims.phone_number_verified === true ? text(claims.phone_number) || null : null
    };
}
