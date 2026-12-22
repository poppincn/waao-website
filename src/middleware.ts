import { defineMiddleware } from "astro:middleware";
import { poppinConfig } from "./auth/poppin";
import { endedElsewhere } from "./auth/sessions";
import { consent, consentPath, metadata } from "./cms/agents/consent";
import { agentGate } from "./cms/agents/gate";
import { canvasPath } from "./cms/edit/protocol";

// 后台只有出圈账号这一种登录方式，唯一的例外是没配出圈账号的本地开发。
// EmDash 自带的安装向导会把第一个打开它的人设成管理员。这里关掉它：
// 内容由 scripts/cms.ts 导入，第一个管理员是 ADMIN_PHONES 里的人用出圈账号登录产生的
export const onRequest = defineMiddleware(async (context, next) => {
    const { url, redirect } = context;
    if (!import.meta.env.DEV || poppinConfig()) {
        if (url.pathname.startsWith("/_emdash/admin/setup")) return redirect("/_emdash/api/auth/poppin/login");
        if (url.pathname.startsWith("/_emdash/admin/invite/accept")) {
            const invite = encodeURIComponent(url.searchParams.get("token") ?? "");
            return redirect(
                `/_emdash/admin/login?invite=${invite}&message=${encodeURIComponent("你受邀加入官网后台。")}`
            );
        }
        if (url.pathname.startsWith("/_emdash/api/setup")) return new Response(null, { status: 404 });
    }
    if (url.pathname.startsWith("/_emdash/") || url.pathname === canvasPath) {
        const ended = await endedElsewhere(context);
        if (ended) return ended;
    }
    if (url.pathname === consentPath) return consent(context, next);
    if (/\/\.well-known\/oauth-/.test(url.pathname)) return metadata(next);
    return url.pathname.startsWith("/_emdash/") ? agentGate(context, next) : next();
});
