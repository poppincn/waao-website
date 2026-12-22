import type { APIRoute } from "astro";
import { getPublicOrigin } from "emdash/api/route-utils";
import { loginFailed, takePending } from "./flow";
import { memberFor, NotAllowed } from "./members";
import { callbackPath, finishLogin, poppinConfig } from "./poppin";

export const prerender = false;

/** GET /_emdash/api/auth/poppin/callback：出圈账号登录后回到这里 */
export const GET: APIRoute = async ({ url, cookies, locals, session, redirect }) => {
    const config = poppinConfig();
    const db = locals.emdash?.db;
    if (!config || !db || !session) return loginFailed(db, "这个环境还没有配置出圈账号登录。");

    const state = url.searchParams.get("state") ?? "";
    const pending = takePending(cookies, state);
    if (!pending) return loginFailed(db, "登录已过期，请重新登录。");
    const code = url.searchParams.get("code");
    if (!code) return loginFailed(db, "没有完成登录。");

    try {
        const origin = getPublicOrigin(url, locals.emdash?.config);
        const identity = await finishLogin(config, `${origin}${callbackPath}`, code, pending);
        const user = await memberFor(db, identity, pending.invite);
        await db
            .updateTable("users")
            .set({ last_login_at: new Date().toISOString() })
            .where("id", "=", user.id)
            .execute();
        // 换一个会话号，登录前就拿到会话号的人不能跟着进来
        await session.regenerate();
        session.set("user", { id: user.id });
        session.set("poppin", { accountId: identity.accountId, sessionId: identity.sessionId, at: Date.now() });
        return redirect(pending.back ?? "/_emdash/admin");
    } catch (error) {
        if (error instanceof NotAllowed) return loginFailed(db, error.message);
        console.error("[出圈账号] 登录失败", error);
        return loginFailed(db, "登录没有成功，请重试。");
    }
};
