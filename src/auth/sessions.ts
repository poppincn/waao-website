// 在出圈账号那边退出、被停用或注销之后，官网后台这边也立即退出。登录会话按会话号存成文件，查不出是谁的，
// 所以记下「哪次登录、哪个账号从什么时候起不算数」，每次进后台时对一下
import type { APIContext } from "astro";
import { getDb } from "emdash/runtime";
import { listGrants, revoke } from "../cms/agents/grants";
import { own } from "../cms/tables";
import type { Db } from "./members";

const keyOf = { session: (id: string) => `sid:${id}`, account: (id: string) => `sub:${id}` };

export async function endSessions({ accountId, sessionId }: { accountId: string | null; sessionId: string | null }) {
    const key = sessionId ? keyOf.session(sessionId) : keyOf.account(accountId!);
    const db = own(await getDb());
    const at = new Date();
    await db
        .insertInto("waao_signed_out")
        .values({ key, at })
        .onConflict(conflict => conflict.column("key").doUpdateSet({ at }))
        .execute();
    // 会话七天没用就过期，更早的记录用不上了
    await db
        .deleteFrom("waao_signed_out")
        .where("at", "<", new Date(at.getTime() - 30 * 86_400_000))
        .execute();
}

/** 这次登录在出圈账号那边已经结束时，清掉会话，返回该给浏览器的回应 */
export async function endedElsewhere({ locals, session, url, redirect }: APIContext): Promise<Response | null> {
    if (!locals.user || locals.tokenScopes) return null;
    const login = await session?.get("poppin");
    if (!login) return null;
    const keys = [keyOf.account(login.accountId), ...(login.sessionId ? [keyOf.session(login.sessionId)] : [])];
    const row = await own(await getDb())
        .selectFrom("waao_signed_out")
        .select("key")
        .where("key", "in", keys)
        .where("at", ">=", new Date(login.at))
        .executeTakeFirst();
    if (!row) return null;
    session?.destroy();
    if (url.pathname.startsWith("/_emdash/api/"))
        return Response.json(
            { error: { code: "NOT_AUTHENTICATED", message: "已在出圈账号退出，请重新登录。" } },
            { status: 401 }
        );
    return redirect(`/_emdash/admin/login?redirect=${encodeURIComponent(url.pathname + url.search)}`);
}

// 由出圈账号停用的才跟着恢复；管理员在官网后台停用的，出圈账号那边怎么变都不动它
const markName = (userId: string) => `waao:disabled_by_account:${userId}`;

/** 出圈账号停用、注销或恢复之后，同步后台的这个人；停用时他授权的代理也一起断开 */
export async function syncMember(db: Db, accountId: string, active: boolean): Promise<void> {
    const member = await db
        .selectFrom("oauth_accounts as account")
        .innerJoin("users", "users.id", "account.user_id")
        .select(["users.id", "users.disabled"])
        .where("account.provider", "=", "poppin")
        .where("account.provider_account_id", "=", accountId)
        .executeTakeFirst();
    if (!member) return;
    const name = markName(member.id);
    if (active) {
        const mark = await db.deleteFrom("options").where("name", "=", name).executeTakeFirst();
        if (mark.numDeletedRows)
            await db.updateTable("users").set({ disabled: 0 }).where("id", "=", member.id).execute();
        return;
    }
    await endSessions({ accountId, sessionId: null });
    if (member.disabled) return;
    await db.updateTable("users").set({ disabled: 1 }).where("id", "=", member.id).execute();
    await db
        .insertInto("options")
        .values({ name, value: "true" })
        .onConflict(conflict => conflict.column("name").doNothing())
        .execute();
    for (const agent of await listGrants(db)) if (agent.owner.id === member.id) await revoke(db, agent.id);
}
