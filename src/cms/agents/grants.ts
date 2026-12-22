// 代理的授权：一次 OAuth 授权或一个 API 令牌算一个代理。EmDash 只记权限范围，这里补上每个代理的级别
import { hashPrefixedToken } from "@emdash-cms/auth";
import type { Db } from "../../auth/members";
import { levels, type Level } from "./policy";

/** 数据库自动填的时间写成「2026-12-22 09:01:06.4+00」，换成浏览器都认的格式 */
const isoTime = (value: unknown) =>
    new Date(
        String(value)
            .replace(" ", "T")
            .replace(/[+-]\d\d$/, "$&:00")
    ).toISOString();

const optionName = (id: string) => `waao:agent_level:${id}`;

export interface Grant {
    id: string;
    name: string;
    level: Level;
    owner: { id: string; name: string };
    createdAt: string;
    lastUsedAt: string | null;
}

// 授权时去掉了「起草」的，本来就只能读
const defaultLevel = (scopes: string[]): Level =>
    scopes.includes("content:write") || scopes.includes("admin") ? "draft" : "read";

function parseLevel(value: string | undefined): Level | undefined {
    const level = value === undefined ? undefined : (JSON.parse(value) as Level);
    return levels.find(item => item === level);
}

/** 没有读写权限范围的，级别再高也没用，所以取两者里低的 */
function effective(scopes: string[], stored: Level | undefined): Level {
    const base = defaultLevel(scopes);
    return base === "read" ? base : (stored ?? base);
}

export async function levelOf(db: Db, id: string, scopes: string[]): Promise<Level> {
    const row = await db.selectFrom("options").select("value").where("name", "=", optionName(id)).executeTakeFirst();
    return effective(scopes, parseLevel(row?.value));
}

// 与 EmDash 的 resolveOAuthToken 同一种算法：令牌续期后不变，也不能拿来反查令牌
const oauthId = (refreshHash: string) => `oauth:${hashPrefixedToken(refreshHash)}`;

export async function listGrants(db: Db): Promise<Grant[]> {
    const now = new Date().toISOString();
    const [oauth, access, tokens, stored] = await Promise.all([
        db
            .selectFrom("_emdash_oauth_tokens as token")
            .innerJoin("users", "users.id", "token.user_id")
            .leftJoin("_emdash_oauth_clients as client", "client.id", "token.client_id")
            .select([
                "token.token_hash as hash",
                "token.scopes",
                "token.created_at as createdAt",
                "client.name as clientName",
                "users.id as userId",
                "users.name as userName"
            ])
            .where("token.token_type", "=", "refresh")
            .where("token.expires_at", ">", now)
            .execute(),
        db
            .selectFrom("_emdash_oauth_tokens")
            .select(["refresh_token_hash as hash", eb => eb.fn.max("created_at").as("at")])
            .where("token_type", "=", "access")
            .groupBy("refresh_token_hash")
            .execute(),
        db
            .selectFrom("_emdash_api_tokens as token")
            .innerJoin("users", "users.id", "token.user_id")
            .select([
                "token.id",
                "token.name",
                "token.scopes",
                "token.created_at as createdAt",
                "token.last_used_at as lastUsedAt",
                "token.expires_at as expiresAt",
                "users.id as userId",
                "users.name as userName"
            ])
            .execute(),
        db.selectFrom("options").select(["name", "value"]).where("name", "like", optionName("%")).execute()
    ]);
    const levelsById = new Map(stored.map(row => [row.name, parseLevel(row.value)]));
    const lastAccess = new Map(access.map(row => [row.hash, isoTime(row.at)]));
    const grant = (
        id: string,
        row: { scopes: string; createdAt: unknown; userId: string; userName: string | null },
        name: string,
        lastUsedAt: string | null
    ): Grant => ({
        id,
        name,
        level: effective(JSON.parse(row.scopes) as string[], levelsById.get(optionName(id))),
        owner: { id: row.userId, name: row.userName ?? "" },
        createdAt: isoTime(row.createdAt),
        lastUsedAt
    });
    return [
        ...oauth.map(row => grant(oauthId(row.hash), row, row.clientName ?? "", lastAccess.get(row.hash) ?? null)),
        ...tokens
            .filter(row => !row.expiresAt || row.expiresAt > now)
            .map(row => grant(row.id, row, row.name, row.lastUsedAt))
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function setLevel(db: Db, id: string, level: Level) {
    const value = JSON.stringify(level);
    await db
        .insertInto("options")
        .values({ name: optionName(id), value })
        .onConflict(conflict => conflict.column("name").doUpdateSet({ value }))
        .execute();
}

export async function revoke(db: Db, id: string) {
    if (id.startsWith("oauth:")) {
        const rows = await db
            .selectFrom("_emdash_oauth_tokens")
            .select("token_hash")
            .where("token_type", "=", "refresh")
            .execute();
        const hash = rows.find(row => oauthId(row.token_hash) === id)?.token_hash;
        if (hash)
            await db
                .deleteFrom("_emdash_oauth_tokens")
                .where(eb => eb.or([eb("token_hash", "=", hash), eb("refresh_token_hash", "=", hash)]))
                .execute();
    } else {
        await db.deleteFrom("_emdash_api_tokens").where("id", "=", id).execute();
    }
    await db.deleteFrom("options").where("name", "=", optionName(id)).execute();
}
