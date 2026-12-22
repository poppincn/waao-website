// 操作记录：谁在什么时候改了、提交了、发布了什么。内容的改动由审核插件的钩子记，其余后台操作由中间件记
import { getDb } from "emdash/runtime";
import { sql } from "kysely";
import { listGrants } from "./agents/grants";
import { identity } from "./agents/identity";
import { own } from "./tables";

export const actions = [
    "create",
    "save",
    "seo",
    "submit",
    "withdraw",
    "return",
    "publish",
    "schedule",
    "unschedule",
    "unpublish",
    "trash",
    "restore",
    "delete",
    "media-add",
    "media-edit",
    "media-replace",
    "media-remove",
    "menu",
    "terms",
    "redirect",
    "crawlers",
    "settings",
    "member-invite",
    "member-edit",
    "member-review",
    "member-disable",
    "member-enable",
    "agent-connect",
    "agent-level",
    "agent-revoke"
] as const;
export type Action = (typeof actions)[number];

export interface Target {
    collection?: string;
    entryId?: string;
    locale?: string;
    title?: string;
    detail?: string;
}

export interface Activity {
    id: string;
    at: string;
    // 为空：到了定时发布的时间，由网站自动完成
    who: { id: string; name: string } | null;
    agent: string | null;
    action: Action;
    collection: string | null;
    entryId: string | null;
    locale: string | null;
    title: string;
    detail: string;
}

/** 记一条。记不上只写日志，不影响正在做的操作 */
export async function record(action: Action, target: Target = {}): Promise<void> {
    const now = identity.getStore();
    try {
        const shared = await getDb();
        const db = own(shared);
        const row = {
            user_id: now?.user?.id ?? null,
            user_name: now?.user?.name ?? "",
            agent: now?.agent ? ((await listGrants(shared)).find(item => item.id === now.agent!.id)?.name ?? "") : null,
            action,
            collection: target.collection ?? null,
            entry_id: target.entryId ?? null,
            locale: target.locale ?? null,
            title: target.title ?? "",
            detail: target.detail ?? ""
        };
        // 编辑器每隔几秒自动保存一次。同一个人接着改同一篇，一小时内只留最后一条
        if (action === "save" && row.entry_id) {
            const last = await db
                .selectFrom("waao_activity")
                .select(["id", "action", "user_id", "agent"])
                .where("entry_id", "=", row.entry_id)
                .where("at", ">", sql<Date>`now() - interval '1 hour'`)
                .orderBy("id", "desc")
                .limit(1)
                .executeTakeFirst();
            if (last?.action === "save" && last.user_id === row.user_id && last.agent === row.agent)
                await db.deleteFrom("waao_activity").where("id", "=", last.id).execute();
        }
        await db.insertInto("waao_activity").values(row).execute();
    } catch (error) {
        console.error("操作记录没有写入：", action, error);
    }
}

export const activityPage = 50;

export interface Filter {
    // 只看这个人的
    userId?: string;
    // 只看这一篇的
    entryId?: string;
    actions?: readonly Action[];
    // 从这一条往前翻
    before?: string;
}

export async function listActivity({ userId, entryId, actions: only, before }: Filter) {
    let query = own(await getDb())
        .selectFrom("waao_activity")
        .selectAll()
        .orderBy("id", "desc")
        .limit(activityPage + 1);
    if (userId) query = query.where("user_id", "=", userId);
    if (entryId) query = query.where("entry_id", "=", entryId);
    if (only) query = query.where("action", "in", only);
    if (before) query = query.where("id", "<", before);
    const rows = await query.execute();
    return {
        hasMore: rows.length > activityPage,
        items: rows.slice(0, activityPage).map((row): Activity => ({
            id: String(row.id),
            at: row.at.toISOString(),
            who: row.user_id ? { id: row.user_id, name: row.user_name } : null,
            agent: row.agent,
            action: row.action as Action,
            collection: row.collection,
            entryId: row.entry_id,
            locale: row.locale,
            title: row.title,
            detail: row.detail
        }))
    };
}

/** 记录里出现过的人，用来筛选 */
export async function peopleInActivity(): Promise<{ id: string; name: string }[]> {
    const rows = await own(await getDb())
        .selectFrom("waao_activity")
        .distinctOn("user_id")
        .select(["user_id", "user_name"])
        .where("user_id", "is not", null)
        .orderBy("user_id")
        .orderBy("id", "desc")
        .execute();
    return rows.map(row => ({ id: row.user_id!, name: row.user_name }));
}
