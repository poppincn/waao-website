// 后台的每个请求都从这里过：带代理令牌的按代理的级别放行，改动要先审核的同事只能起草，其余的人不受影响
import type { APIContext, MiddlewareNext } from "astro";
import { record } from "../activity";
import { adminAction, subjectOf, toolAction } from "../activity-routes";
import { editOf, memberRefusal } from "../review/member-policy";
import { fileReplaced, mediaTag } from "../images";
import { needsReview } from "../review/members";
import { levelOf } from "./grants";
import { identity } from "./identity";
import { allows, allowsRest, entryTools, instructions, refusal, slugOnly, type EntryState, type Level } from "./policy";

type Emdash = App.Locals["emdash"];
type Json = Record<string, unknown>;

const api = "/_emdash/api/";
const mcpPath = `${api}mcp`;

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
    if (message.method === "tools/call") {
        const { name, arguments: input } = message.params as Json;
        const done = toolAction(String(name), isObject(input) ? input : {});
        if (done && response.ok && !(await response.clone().text()).includes('"isError":true'))
            await record(done.action, done.target);
    }
    if (message.method === "tools/list")
        return amend(response, result => ({
            ...result,
            tools: (result.tools as { name: string }[]).filter(tool => allows(level, tool.name))
        }));
    if (message.method === "initialize")
        return amend(response, result => ({ ...result, instructions: instructions(level) }));
    return response;
}

const refuse = (code: string, message: string) => Response.json({ error: { code, message } }, { status: 403 });

const jsonOf = async (request: Request): Promise<Json> => {
    if (!request.headers.get("content-type")?.includes("json")) return {};
    const body: unknown = await request
        .clone()
        .json()
        .catch(() => null);
    return isObject(body) ? body : {};
};

async function nameOf(emdash: Emdash, path: string): Promise<string> {
    const subject = subjectOf(path);
    if (!subject) return "";
    const row =
        subject.table === "media"
            ? await emdash.db
                  .selectFrom("media")
                  .select("filename as name")
                  .where("id", "=", subject.id)
                  .executeTakeFirst()
            : await emdash.db.selectFrom("users").select("name").where("id", "=", subject.id).executeTakeFirst();
    return row?.name ?? "";
}

/** 人用浏览器登录后台的写操作：先看能不能做，做成了再记一笔 */
async function person(
    { request, cache }: Pick<APIContext, "request" | "cache">,
    path: string,
    emdash: Emdash,
    reviewed: boolean,
    next: MiddlewareNext
) {
    const { method } = request;
    const body = await jsonOf(request);
    const edit = editOf(method, path);
    const skipsDraft = edit && slugOnly(edit.tool, body);
    if (skipsDraft) return refuse("SKIPS_DRAFT", skipsDraft);
    if (reviewed) {
        const reason = memberRefusal(
            method,
            path,
            body,
            edit ? await entryState(emdash, edit.tool, edit.args) : undefined
        );
        if (reason) return refuse("NEEDS_REVIEW", reason);
    }
    const done = adminAction(method, path, body);
    const title = done ? await nameOf(emdash, path) : "";
    const response = await next();
    if (response.status >= 400 && method === "DELETE" && (await response.clone().text()).includes("DELETE_BLOCKED"))
        return refuse("DELETE_BLOCKED", "首页不能删除，删掉后网站会打不开。");
    if (!done || !response.ok) return response;
    if (done.action === "media-replace") {
        await fileReplaced(subjectOf(path)!.id);
        if (cache.enabled) await cache.invalidate({ tags: [mediaTag] });
    }
    await record(done.action, { ...(title ? { title } : {}), ...done.target });
    return response;
}

export async function agentGate(context: APIContext, next: MiddlewareNext): Promise<Response> {
    const { locals, request, url } = context;
    const { emdash, user, tokenScopes, tokenId } = locals;
    if (!emdash?.db || !user) return next();
    const me = { id: user.id, name: user.name, role: user.role };
    const isApi = url.pathname.startsWith(api);
    const isWrite = request.method !== "GET" && request.method !== "HEAD";
    const reviewed = isApi && (await needsReview(emdash.db, user.id));
    if (!tokenScopes)
        return identity.run({ emdash, user: me, reviewed }, () =>
            isApi && isWrite ? person(context, url.pathname.slice(api.length), emdash, reviewed, next) : next()
        );

    const id = tokenId ?? "";
    const granted = await levelOf(emdash.db, id, tokenScopes);
    // 代理能做的不超过授权的那个人
    const agent = { id, level: reviewed && granted === "publish" ? "draft" : granted } as const;
    return identity.run({ emdash, user: me, reviewed, agent }, () => {
        if (url.pathname === mcpPath) return mcp(request, emdash, agent.level, next);
        if (allowsRest(agent.level, request.method, url.pathname)) return next();
        return refuse("AGENT_NOT_ALLOWED", `代理请通过 MCP（${mcpPath}）操作，这个接口不向代理开放。`);
    });
}
