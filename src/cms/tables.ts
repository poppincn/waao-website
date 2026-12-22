// 官网自己加的表。EmDash 的插件存储一条一个 JSON，不能按时间翻页，也不能原子累加，所以另建。
// 由 scripts/cms.ts 在启动网站之前建好；只加表、加列，上一版网站也能接着跑
import { sql, type Generated, type Kysely } from "kysely";

export interface OwnTables {
    waao_activity: {
        id: Generated<string>;
        at: Generated<Date>;
        user_id: string | null;
        user_name: string;
        agent: string | null;
        action: string;
        collection: string | null;
        entry_id: string | null;
        locale: string | null;
        title: string;
        detail: string;
    };
    // 出圈账号那边退出或停用了的登录。key 是 sid:会话号 或 sub:账号号
    waao_signed_out: { key: string; at: Date };
    // 每张图缩好了哪几种宽度，widths 为空还没处理过。文件被替换一次 version 加一，写在地址后面让浏览器重新下载
    // steps 是按哪一版档位缩的（image-widths.ts），card 是有没有裁好分享用的那一张
    waao_image_sizes: {
        storage_key: string;
        widths: number[] | null;
        version: Generated<number>;
        steps: Generated<number>;
        card: Generated<boolean>;
    };
    // 每天每一页的次数，见 visits/visits.ts
    waao_visits: { day: string; kind: string; source: string; path: string; count: number };
}

/** 和 EmDash 共用一个连接池，只是换成这几张表的类型 */
export const own = (db: unknown) => db as Kysely<OwnTables>;

export async function createOwnTables(shared: unknown) {
    const db = own(shared);
    await sql`
        create table if not exists waao_activity (
            id bigserial primary key,
            at timestamptz not null default now(),
            user_id text,
            user_name text not null default '',
            agent text,
            action text not null,
            collection text,
            entry_id text,
            locale text,
            title text not null default '',
            detail text not null default ''
        )
    `.execute(db);
    await sql`
        create table if not exists waao_image_sizes (
            storage_key text primary key,
            widths integer[],
            version integer not null default 0
        )
    `.execute(db);
    await sql`alter table waao_image_sizes add column if not exists card boolean not null default false`.execute(db);
    await sql`alter table waao_image_sizes add column if not exists steps integer not null default 1`.execute(db);
    await sql`
        create table if not exists waao_visits (
            day date not null,
            kind text not null,
            source text not null,
            path text not null,
            count integer not null,
            primary key (day, kind, source, path)
        )
    `.execute(db);
    await sql`create table if not exists waao_signed_out (key text primary key, at timestamptz not null)`.execute(db);
    await sql`create index if not exists waao_activity_entry on waao_activity (entry_id, id)`.execute(db);
    await sql`create index if not exists waao_activity_user on waao_activity (user_id, id)`.execute(db);
}
