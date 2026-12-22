import type { APIRoute } from "astro";
import { isAccountActive, PoppinError, poppinConfig, verifyAccountEvent } from "./poppin";
import { syncMember } from "./sessions";

export const prerender = false;

const headers = { "Cache-Control": "no-store" };

/** POST：账号资料变了、被停用或注销后，出圈账号的服务器来通知。处理失败回 5xx，它会退避重投 */
export const POST: APIRoute = async ({ request, locals }) => {
    const config = poppinConfig();
    const db = locals.emdash?.db;
    if (!config || !db) return new Response(null, { status: 503, headers });
    let event: Awaited<ReturnType<typeof verifyAccountEvent>>;
    try {
        event = await verifyAccountEvent(config, await request.text());
    } catch (error) {
        if (!(error instanceof PoppinError)) throw error;
        console.warn("[出圈账号] 账号通知没通过校验：", error.message);
        // RFC 8935 第 2.3 节的错误格式
        return Response.json({ err: "invalid_request", description: "通知没通过校验" }, { status: 400, headers });
    }
    await syncMember(db, event.accountId, !event.deleted && (await isAccountActive(config, event.accountId)));
    return new Response(null, { status: 202, headers });
};
