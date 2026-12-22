import type { APIRoute } from "astro";
import { PoppinError, poppinConfig, verifyLogout } from "./poppin";
import { endSessions } from "./sessions";

export const prerender = false;

const headers = { "Cache-Control": "no-store" };

/** POST：在出圈账号那边退出后，它的服务器来通知。同一份通知再来一次照样 200 */
export const POST: APIRoute = async ({ request }) => {
    const config = poppinConfig();
    const form = await request.formData().catch(() => null);
    const token = form?.get("logout_token");
    if (!config || typeof token !== "string")
        return Response.json({ error: "invalid_request" }, { status: 400, headers });
    try {
        await endSessions(await verifyLogout(config, token));
        return new Response(null, { status: 200, headers });
    } catch (error) {
        if (!(error instanceof PoppinError)) throw error;
        console.warn("[出圈账号] 登出通知没通过校验：", error.message);
        return Response.json({ error: "invalid_request" }, { status: 400, headers });
    }
};
