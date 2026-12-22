// 页面上的统计脚本往这里报一声（见 src/layouts/Base.astro）
import type { APIRoute } from "astro";
import { isRobot } from "../../cms/visits/sources";
import { countView } from "../../cms/visits/visits";

const text = (value: unknown) => (typeof value === "string" ? value.slice(0, 500) : "");

export const POST: APIRoute = async ({ request, cookies }) => {
    const userAgent = request.headers.get("user-agent") ?? "";
    // 登录过后台的同事自己看网站，不算访客；会运行脚本的爬虫也不算
    if (!cookies.has("astro-session") && !isRobot(userAgent)) {
        const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
        if (body)
            await countView(
                text(body.path),
                body.arrived === true
                    ? {
                          referrer: text(body.referrer),
                          campaign: text(body.campaign),
                          userAgent
                      }
                    : undefined
            );
    }
    return new Response(null, { status: 204 });
};
