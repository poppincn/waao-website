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
    // 在出圈账号那边的会话号，那边退出时按它结束这里的登录
    sessionId: string | null;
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
// 下面两个由出圈账号的服务器直接调用，地址登记在它的产品配置里（deploy/README.md）
export const logoutPath = "/_emdash/api/auth/poppin/backchannel-logout";
export const accountChangedPath = "/_emdash/api/auth/poppin/account-changed";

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
const basicOf = ({ clientId, clientSecret }: Config) =>
    `Basic ${Buffer.from(`${formEncode(clientId)}:${formEncode(clientSecret)}`).toString("base64")}`;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export async function finishLogin(
    config: Config,
    redirectUri: string,
    code: string,
    { nonce, verifier }: PendingLogin
): Promise<PoppinIdentity> {
    const { metadata, keys } = await discover(config);
    const response = await get(metadata.token_endpoint, {
        method: "POST",
        headers: { authorization: basicOf(config), accept: "application/json" },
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
    return {
        accountId: claims.sub!,
        name: text(claims.name) || text(claims.nickname),
        phone: claims.phone_number_verified === true ? text(claims.phone_number) || null : null,
        sessionId: text(claims.sid) || null
    };
}

/** 出圈账号的服务器推来的令牌：签名、签发方、受众和类型都要对，签发超过十分钟的当作重放 */
async function verifyPushed(config: Config, token: string, typ: string): Promise<Record<string, unknown>> {
    const { keys } = await discover(config);
    try {
        const { payload } = await jwtVerify(token.trim(), keys, {
            issuer: config.issuer,
            audience: config.clientId,
            algorithms: ["RS256"],
            typ,
            clockTolerance: 30,
            maxTokenAge: 600,
            requiredClaims: ["jti"]
        });
        return payload;
    } catch (error) {
        throw new PoppinError("推送的令牌验不过", { cause: error });
    }
}

const has = (events: unknown, name: string) => typeof events === "object" && events !== null && name in events;

/** 后端登出通知（OIDC Back-Channel Logout）。带会话号时只结束那一次登录，没有时结束这个人的全部登录 */
export async function verifyLogout(config: Config, token: string) {
    const { events, nonce, sub, sid } = await verifyPushed(config, token, "logout+jwt");
    if (!has(events, "http://schemas.openid.net/event/backchannel-logout") || nonce !== undefined)
        throw new PoppinError("不是登出令牌");
    if (!text(sub) && !text(sid)) throw new PoppinError("登出令牌里没有说是谁");
    return { accountId: text(sub) || null, sessionId: text(sid) || null };
}

/** 账号通知（RFC 8935 推送的安全事件）：资料变了，或者账号注销了。通知不带资料，变了什么要另外去取 */
export async function verifyAccountEvent(config: Config, token: string) {
    const { events, sub } = await verifyPushed(config, token, "secevent+jwt");
    const deleted = has(events, "urn:poppin:event:account-deleted");
    if (!deleted && !has(events, "urn:poppin:event:account-changed")) throw new PoppinError("不认识的账号事件");
    if (!text(sub)) throw new PoppinError("账号通知里没有说是谁");
    return { accountId: text(sub), deleted };
}

/** 这个账号在出圈账号里还能不能用 */
export async function isAccountActive(config: Config, accountId: string): Promise<boolean> {
    const response = await get(`${config.issuer}/api/product/accounts/${encodeURIComponent(accountId)}`, {
        headers: { authorization: basicOf(config), accept: "application/json" }
    });
    const body = (await response.json().catch(() => null)) as { code?: unknown; disabled?: unknown } | null;
    if (response.status === 404 && body?.code === "account_not_found") return false;
    if (!response.ok || typeof body?.disabled !== "boolean")
        throw new PoppinError(`取账号资料失败（${response.status}）`);
    return !body.disabled;
}
