import type { AstroCookies } from "astro";
import type { Db } from "./members";
import type { PendingLogin } from "./poppin";

export interface Pending extends PendingLogin {
    invite?: string;
    // 登录后回到后台的哪一页，例如给代理授权的那一页
    back?: string;
}

/** 只回本站后台的地址。太长的不留：暂存在 Cookie 里，浏览器一个 Cookie 最多 4 KB */
export function backTo(value: string | null): string | undefined {
    if (!value || value.length > 2000 || !URL.canParse(value, "https://site.invalid")) return;
    const { origin, pathname, search } = new URL(value, "https://site.invalid");
    if (origin === "https://site.invalid" && /^\/_emdash\/(admin|oauth)(\/|$)/.test(pathname)) return pathname + search;
}

// 跳去登录到回来，留十分钟。暂存的东西只放在这个浏览器的 HttpOnly Cookie 里：别的浏览器拿到回调地址也登录不进来
const maxAge = 600;
const path = "/_emdash/api/auth/poppin/";
// 每次登录一个 Cookie，同时开两个标签页登录不会互相顶掉
const cookieName = (state: string) => `poppin_login_${state.slice(0, 16)}`;

export function savePending(cookies: AstroCookies, origin: string, pending: Pending) {
    cookies.set(cookieName(pending.state), JSON.stringify(pending), {
        path,
        maxAge,
        httpOnly: true,
        // 从出圈账号跳回来是跨站导航，Strict 会带不上
        sameSite: "lax",
        secure: origin.startsWith("https:")
    });
}

/** 取出暂存的东西并删掉：同一个 state 只能回调一次 */
export function takePending(cookies: AstroCookies, state: string): Pending | null {
    const name = cookieName(state);
    const value = cookies.get(name)?.value;
    cookies.delete(name, { path });
    if (!value) return null;
    try {
        const pending = JSON.parse(value) as Pending;
        return pending.state === state ? pending : null;
    } catch {
        return null;
    }
}

/**
 * 登录没成时回到后台的登录页说明原因。后台还没有任何人时，EmDash 会把登录页转去安装向导、再转回出圈账号，来回绕圈，
 * 所以这时直接显示文字
 */
export async function loginFailed(db: Db | undefined, message: string): Promise<Response> {
    const anyone = await db?.selectFrom("users").select("id").limit(1).executeTakeFirst();
    if (!anyone)
        return new Response(message, { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    const location = `/_emdash/admin/login?error=poppin&message=${encodeURIComponent(message)}`;
    return new Response(null, { status: 302, headers: { Location: location } });
}
