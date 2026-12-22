// 每次发布时在启动网站之前执行，可重复：升级后台数据库的表结构，把 cms/schema.ts 的内容结构写进去；
// 新的数据库还会导入仓库里的首页、导航与分类，只导一次，之后内容以后台为准。
// 数据库与存储的连接从环境变量读（见 .env.example），不接受命令行参数。
import { createDialect } from "emdash/db/postgres";
import { createDirectMigrationExecutor, getCoreMigrationIdentity } from "emdash/migrations";
import { applySeed, validateSeed, type SeedApplyOptions, type SeedFile } from "emdash/seed";
import { Kysely } from "kysely";
import { content } from "../cms/content.ts";
import { schema } from "../cms/schema.ts";
import { createStorage } from "../src/cms/storage.ts";
import { defaultLocale, locales } from "../src/i18n/locales.ts";
import { buckets, mediaDir, pull } from "./tos.ts";

// 导入完成的标记，和 EmDash 自己的标记放在同一张表里
const imported = "waao:content_imported";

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

async function importContent() {
    const done = await db.selectFrom("options").select("name").where("name", "=", imported).executeTakeFirst();
    if (done) return;
    // 线上的容器里没有 media/，从本环境的桶里取；本地开发先运行 pnpm media:pull
    const bucket = process.env.S3_BUCKET ?? "";
    if (buckets.includes(bucket)) await pull(bucket);
    // 上次导到一半中断时，已经进库的内容跳过
    const {
        content: pages,
        media,
        menus
    } = await apply(content, {
        includeContent: true,
        onConflict: "skip",
        storage: createStorage(),
        mediaBasePath: mediaDir
    });
    await db.insertInto("options").values({ name: imported, value: "true" }).execute();
    console.log("导入内容：", JSON.stringify({ pages, media, menus }));
}

try {
    await migrate();
    const { blockTypes, collections, fields } = await apply(schema, { onConflict: "update" });
    console.log("内容结构：", JSON.stringify({ blockTypes, collections, fields }));
    await importContent();
} finally {
    await db.destroy();
}
