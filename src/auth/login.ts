import type { APIRoute } from "astro";
import { getPublicOrigin } from "emdash/api/route-utils";
import { backTo, loginFailed, savePending } from "./flow";
import { callbackPath, poppinConfig, startLogin } from "./poppin";

export const prerender = false;

/** GET /_emdash/api/auth/poppin/login：跳去出圈账号登录。带 invite 时，登录回来顺便接受邀请；带 redirect 时，登录后回到那一页 */
export const GET: APIRoute = async ({ url, cookies, locals, redirect }) => {
    const config = poppinConfig();
    const db = locals.emdash?.db;
    if (!config) return loginFailed(db, "这个环境还没有配置出圈账号登录。");
    const origin = getPublicOrigin(url, locals.emdash?.config);
    try {
        const { url: target, pending } = await startLogin(config, `${origin}${callbackPath}`);
        const invite = url.searchParams.get("invite");
        const back = backTo(url.searchParams.get("redirect"));
        savePending(cookies, origin, {
            ...pending,
            ...(invite && /^[\w-]{1,256}$/.test(invite) ? { invite } : {}),
            ...(back ? { back } : {})
        });
        return redirect(target);
    } catch (error) {
        console.error("[出圈账号] 发起登录失败", error);
        return loginFailed(db, "暂时连不上出圈账号，请稍后再试。");
    }
};
