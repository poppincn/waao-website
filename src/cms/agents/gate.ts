// 代理令牌的每个请求都从这里过。人用浏览器登录的请求不受影响
import type { APIContext, MiddlewareNext } from "astro";
import { levelOf } from "./grants";
import { identity } from "./identity";
import { allows, allowsRest, entryTools, instructions, refusal, type EntryState, type Level } from "./policy";

type Emdash = App.Locals["emdash"];
type Json = Record<string, unknown>;

const mcpPath = "/_emdash/api/mcp";

const isObject = (value: unknown): value is Json =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const reply = (id: unknown, body: Json) =>
    Response.json({ jsonrpc: "2.0", id: id ?? null, ...body }, { headers: { "Cache-Control": "private, no-store" } });

async function entryState(emdash: Emdash, tool: string, args: Json): Promise<EntryState | undefined> {
    let { collection, id } = args as { collection?: string; id?: string };
    if (tool === "revision_restore") {
        const revision = await emdash.handleRevisionGet(String(args.revisionId));
        if (!revision.success) return;
        ({ collection, entryId: id } = revision.data.item);
    }
    const locale = typeof args.locale === "string" ? args.locale : undefined;
    const entry = await emdash.handleContentGetForWrite(String(collection), String(id), locale);
    if (!entry.success) return;
    const { status, scheduledAt } = entry.data.item;
    return { status, scheduledAt: scheduledAt ?? null };
}

/** 改 MCP 返回的那一条消息。EmDash 用 SSE 返回，整条 JSON 在一行里 */
async function amend(response: Response, change: (result: Json) => Json): Promise<Response> {
    const text = (await response.text()).replace(/^(data: )?(\{.*\})$/gm, (line, prefix = "", json: string) => {
        const message = JSON.parse(json) as Json;
        return isObject(message.result)
            ? prefix + JSON.stringify({ ...message, result: change(message.result) })
            : line;
    });
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return new Response(text, { status: response.status, headers });
}

// 审核工具的定义写在本仓库里，不用每次发布后再到后台点一次「允许代理使用」
let reviewTools: Promise<void> | undefined;
async function enableReviewTools(emdash: Emdash) {
    const tools = await emdash.getPluginMcpTools("review");
    const consent = emdash.serializePluginMcpConsent(tools, "review");
    const version = emdash.configuredPlugins.find(plugin => plugin.id === "review")!.version;
    const values = { version, mcp_tools_enabled: 1, mcp_tools_consent: consent };
    await emdash.db
        .insertInto("_plugin_state")
        .values({ plugin_id: "review", status: "active", ...values })
        .onConflict(conflict => conflict.column("plugin_id").doUpdateSet(values))
        .execute();
}

async function mcp(request: Request, emdash: Emdash, level: Level, next: MiddlewareNext): Promise<Response> {
    if (request.method !== "POST") return next();
    const message: unknown = await request
        .clone()
        .json()
        .catch(() => undefined);
    // 2025-06-18 版起 MCP 不再有批量请求；一次一条才能逐个检查
    if (!isObject(message)) return reply(null, { error: { code: -32600, message: "一次只能发一条 JSON-RPC 消息" } });

    if (message.method === "tools/call") {
        const { name, arguments: input } = isObject(message.params) ? message.params : ({} as Json);
        const args = isObject(input) ? input : {};
        const tool = String(name);
        const entry = level === "draft" && entryTools.has(tool) ? await entryState(emdash, tool, args) : undefined;
        const reason = refusal(level, tool, args, entry);
        if (reason) return reply(message.id, { result: { content: [{ type: "text", text: reason }], isError: true } });
    }

    reviewTools ??= enableReviewTools(emdash);
    reviewTools.catch(() => (reviewTools = undefined));
    await reviewTools;

    const response = await next();
    if (message.method === "tools/list")
        return amend(response, result => ({
            ...result,
            tools: (result.tools as { name: string }[]).filter(tool => allows(level, tool.name))
        }));
    if (message.method === "initialize")
        return amend(response, result => ({ ...result, instructions: instructions(level) }));
    return response;
}

export async function agentGate({ locals, request, url }: APIContext, next: MiddlewareNext): Promise<Response> {
    const { emdash, user, tokenScopes, tokenId } = locals;
    if (!emdash?.db || !user) return next();
    const person = { id: user.id, name: user.name, role: user.role };
    if (!tokenScopes) return identity.run({ emdash, user: person }, () => next());

    const id = tokenId ?? "";
    const agent = { id, level: await levelOf(emdash.db, id, tokenScopes) };
    return identity.run({ emdash, user: person, agent }, () => {
        if (url.pathname === mcpPath) return mcp(request, emdash, agent.level, next);
        if (allowsRest(agent.level, request.method, url.pathname)) return next();
        return Response.json(
            {
                error: {
                    code: "AGENT_NOT_ALLOWED",
                    message: `代理请通过 MCP（${mcpPath}）操作，这个接口不向代理开放。`
                }
            },
            { status: 403 }
        );
    });
}
