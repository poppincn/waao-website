// 操作记录里，正文之外的后台操作由中间件认出来：哪个接口（或代理的哪个工具）算哪一种操作。
// 正文的新建、保存和发布由审核插件的钩子记，媒体上传也是
import type { Action, Target } from "./activity";

type Body = Record<string, unknown>;
interface Done {
    action: Action;
    target: Target;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");
const simple = (action: Action) => (): Done => ({ action, target: {} });
const terms = (_: string[], body: Body): Done => ({ action: "terms", target: { title: text(body.label) } });
// 搜索设置没有草稿，改了就上线，所以和存草稿分开记
const seo = (collection: unknown, id: unknown, body: Body): Done | null =>
    body.seo ? { action: "seo", target: { collection: text(collection), entryId: text(id) } } : null;

const routes: [method: RegExp, path: RegExp, done: (match: string[], body: Body) => Done | null][] = [
    [/^PUT$/, /^content\/([^/]+)\/([^/]+)$/, ([, collection, id], body) => seo(collection, id, body)],
    [/^PUT$/, /^media\/[^/]+$/, simple("media-edit")],
    [/^PUT$/, /^media\/[^/]+\/replace$/, simple("media-replace")],
    [/^DELETE$/, /^media\/[^/]+$/, simple("media-remove")],
    [/^(POST|PUT|DELETE)$/, /^menus(\/|$)/, simple("menu")],
    [/^(POST|PUT|DELETE)$/, /^taxonomies(\/|$)/, terms],
    [
        /^(POST|PUT|DELETE)$/,
        /^redirects(\/(?!404s)[^/]+)?$/,
        (_, { source, destination }) => ({
            action: "redirect",
            target: { title: [text(source), text(destination)].filter(Boolean).join(" → ") }
        })
    ],
    [/^POST$/, /^settings$/, simple("settings")],
    [/^POST$/, /^auth\/invite$/, simple("member-invite")],
    [/^PUT$/, /^admin\/users\/[^/]+$/, simple("member-edit")],
    [/^POST$/, /^admin\/users\/[^/]+\/disable$/, simple("member-disable")],
    [/^POST$/, /^admin\/users\/[^/]+\/enable$/, simple("member-enable")]
];

/** path 是 /_emdash/api/ 后面的部分 */
export function adminAction(method: string, path: string, body: Body): Done | null {
    for (const [verb, pattern, done] of routes) {
        const match = verb.test(method) && pattern.exec(path);
        if (match) return done(match, body);
    }
    return null;
}

/** 代理用 MCP 工具做的 */
export function toolAction(tool: string, args: Body): Done | null {
    if (tool === "content_update") return seo(args.collection, args.id, args);
    if (tool === "menu_update" || tool === "menu_set_items") return { action: "menu", target: {} };
    if (/^taxonomy_(create|update|delete)_term$/.test(tool)) return terms([], args);
    if (tool === "settings_update") return { action: "settings", target: {} };
    if (tool === "media_update") return { action: "media-edit", target: {} };
    return null;
}

/** 改的是哪个文件、哪位同事。删掉之后就查不到名字了，要在操作之前问 */
export const subjectOf = (path: string) => {
    const match = /^(media|admin\/users)\/([^/]+)/.exec(path);
    return match && { table: match[1] === "media" ? ("media" as const) : ("users" as const), id: match[2]! };
};
