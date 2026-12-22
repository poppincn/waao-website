// 每次发布时在启动网站之前执行，可重复：升级后台数据库的表结构，把 cms/schema.ts 的内容结构写进去；
// 仓库里的初始内容分批导入，每一批在一个数据库里只导一次，之后内容以后台为准。
// 数据库与存储的连接从环境变量读（见 .env.example），不接受命令行参数。
import { createDialect } from "emdash/db/postgres";
import { createDirectMigrationExecutor, getCoreMigrationIdentity } from "emdash/migrations";
import { applySeed, validateSeed, type SeedApplyOptions, type SeedFile } from "emdash/seed";
import { Kysely } from "kysely";
import { content, firstNav, pages } from "../cms/content.ts";
import { schema } from "../cms/schema.ts";
import { createStorage } from "../src/cms/storage.ts";
import { createOwnTables } from "../src/cms/tables.ts";
import { defaultLocale, locales } from "../src/i18n/locales.ts";
import { buckets, mediaDir, pull } from "./tos.ts";

async function migrate() {
    const identity = await getCoreMigrationIdentity();
    const executor = createDirectMigrationExecutor({
        target: { kind: "postgres", label: process.env.PGDATABASE ?? "", fingerprint: identity.fingerprint },
        createDialect: () => createDialect({ pool: { min: 0, max: 1 } })
    });
    const report = await executor.execute({
        action: "apply",
        i18n: { defaultLocale, locales: [...locales], prefixDefaultLocale: false },
        artifact: { emdashVersion: identity.emdashVersion, migrationSetFingerprint: identity.fingerprint }
    });
    console.log(`数据库升级：执行了 ${report.executed.length} 项`);
}

const db = new Kysely<Parameters<typeof applySeed>[0] extends Kysely<infer D> ? D : never>({
    dialect: createDialect({ pool: { min: 0, max: 2 } })
});

async function apply(seed: SeedFile, options: SeedApplyOptions) {
    const { valid, errors } = validateSeed(seed);
    if (!valid) throw new Error(`内容定义有误：\n${errors.join("\n")}`);
    return applySeed(db, seed, options);
}

async function navUntouched() {
    const rows = await db
        .selectFrom("_emdash_menu_items as item")
        .innerJoin("_emdash_menus as menu", "menu.id", "item.menu_id")
        .select(["menu.locale", "item.label", "item.custom_url"])
        .where("menu.name", "=", "primary")
        .orderBy("item.sort_order")
        .execute();
    return locales.every(locale => {
        const now = rows.filter(row => row.locale === locale).map(row => [row.label, row.custom_url]);
        return JSON.stringify(now) === JSON.stringify(firstNav(locale).map(({ label, url }) => [label, url]));
    });
}

// 每一批导完后在 options 表里留下标记，和 EmDash 自己的标记放在同一张表里
const batches: { name: string; label: string; seed: () => Promise<SeedFile> }[] = [
    { name: "waao:content_imported", label: "首页、导航与分类", seed: async () => content },
    {
        name: "waao:pages_imported",
        label: "作品、关于我们、常见问题",
        seed: async () => ((await navUntouched()) ? { ...pages, menus: content.menus } : pages)
    }
];

const mediaOf = (seed: SeedFile) =>
    new Set([...JSON.stringify(seed).matchAll(/"\$media":\{"file":"([^"]+)"/g)].map(([, file]) => file));

async function importContent() {
    const bucket = process.env.S3_BUCKET ?? "";
    for (const { name, label, seed } of batches) {
        const done = await db.selectFrom("options").select("name").where("name", "=", name).executeTakeFirst();
        if (done) continue;
        const batch = await seed();
        // 线上的容器里没有 media/，从本环境的桶里取；本地开发先运行 pnpm media:pull
        if (buckets.includes(bucket)) await pull(bucket, mediaOf(batch));
        // 上次导到一半中断时，已经进库的内容跳过
        const result = await apply(batch, {
            includeContent: true,
            onConflict: "skip",
            storage: createStorage(),
            mediaBasePath: mediaDir
        });
        await db.insertInto("options").values({ name, value: "true" }).execute();
        console.log(`导入${label}：`, JSON.stringify({ ...result.content, media: result.media, menus: result.menus }));
    }
}

try {
    await migrate();
    await createOwnTables(db);
    const { blockTypes, collections, fields } = await apply(schema, { onConflict: "update" });
    console.log("内容结构：", JSON.stringify({ blockTypes, collections, fields }));
    await importContent();
} finally {
    await db.destroy();
}
