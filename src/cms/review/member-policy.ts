// 「改动要先审核」的同事在后台能做什么：起草、传图、提交，其余会直接作用到线上的都不行。
// 和代理的清单一样只列允许的（src/cms/agents/policy.ts），没列的一律拦下
import { riskOf, type EntryState } from "../agents/policy";

type Body = Record<string, unknown>;

const entry = "content/([^/]+)/([^/]+)";
const entryArgs = ([, collection, id]: string[]) => ({ collection, id });
// 改的是哪一篇已有内容，对应到代理的哪个工具；判断会不会直接上线时用
const edits: [method: string, path: RegExp, tool: string, args: (match: string[]) => Body][] = [
    ["PUT", new RegExp(`^${entry}$`), "content_update", entryArgs],
    ["DELETE", new RegExp(`^${entry}$`), "content_delete", entryArgs],
    ["POST", new RegExp(`^${entry}/discard-draft$`), "content_discard_draft", entryArgs],
    [
        "POST",
        new RegExp(`^${entry}/terms/[^/]+$`),
        "content_update",
        match => ({ ...entryArgs(match), taxonomies: true })
    ],
    ["POST", /^revisions\/([^/]+)\/restore$/, "revision_restore", ([, revisionId]) => ({ revisionId })]
];
const free: [method: RegExp, path: RegExp][] = [
    [/^POST$/, /^content\/[^/]+$/],
    [/^POST$/, new RegExp(`^${entry}/(duplicate|restore|preview-url|revisions|room)$`)],
    [/^(POST|DELETE)$/, new RegExp(`^${entry}/lock$`)],
    [/^(POST|PATCH|DELETE)$/, new RegExp(`^${entry}/threads(/|$)`)],
    // 换掉或删掉已经在用的文件，线上会跟着变，所以只能传新的、改说明
    [/^POST$/, /^media(\/upload-url|\/[^/]+\/confirm|\/folders)?$/],
    [/^PUT$/, /^media\/[^/]+(\/upload)?$/],
    // 审核插件自己的接口各自判断
    [/^POST$/, /^plugins\/review\//],
    [/^(POST|PATCH|DELETE)$/, /^(auth|oauth)\//]
];

export interface Edit {
    tool: string;
    args: Body;
}

/** 这个请求改的是哪一篇；不是改已有内容时返回 null */
export function editOf(method: string, path: string): Edit | null {
    for (const [verb, pattern, tool, args] of edits) {
        const match = method === verb && pattern.exec(path);
        if (match) return { tool, args: args(match) };
    }
    return null;
}

const ask = "请让能发布的同事处理。";

/** 不允许时返回显示在后台里的原因，允许时返回 null。path 是 /_emdash/api/ 后面的部分 */
export function memberRefusal(method: string, path: string, body: Body, state?: EntryState): string | null {
    const edit = editOf(method, path);
    if (!edit) {
        if (method === "POST" && /^content\/[^/]+\/[^/]+\/(publish|schedule)$/.test(path))
            return "你的改动要先审核。请在编辑页右侧的「审核」里提交，通过后上线。";
        if (!free.some(([verb, pattern]) => verb.test(method) && pattern.test(path)))
            return `你的改动要先审核，这一项没有草稿，保存就会上线。${ask}`;
        return body.status !== undefined && body.status !== "draft" ? "你的改动要先审核，请先存成草稿。" : null;
    }
    const risk = riskOf(edit.tool, { ...body, ...edit.args }, state);
    switch (risk) {
        case null:
            return body.status !== undefined && body.status !== "draft" ? "你的改动要先审核，请先存成草稿。" : null;
        case "missing":
            return "没有找到这篇内容。";
        case "scheduled":
            return "这篇内容已经定时发布，现在改动会跟着一起上线。请让能发布的同事先取消定时。";
        case "delete":
        case "hide":
            return `这篇内容已经上线，这样做会让它从网站上消失。${ask}`;
        default:
            return `这篇内容已经上线，${risk.labels.join("、")}没有草稿，保存就会上线。${ask}`;
    }
}
