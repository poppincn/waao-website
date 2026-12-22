// AI 公司的爬虫，以及外宣在后台关掉了哪些。只列能用 robots.txt 单独控制的，用途以各家的说明为准（2026-12-22 核对）：
//   OpenAI      https://developers.openai.com/api/docs/bots
//   Anthropic   https://support.claude.com/en/articles/8896518
//   Perplexity  https://docs.perplexity.ai/docs/resources/perplexity-crawlers
//   Google      https://developers.google.com/crawling/docs/google-extended
//   Common Crawl https://commoncrawl.org/ccbot
// 字节跳动没有公布 Bytespider 的用途；DeepSeek、元宝等没有公布爬虫名称，这里控制不了。
// Google、必应、百度的搜索爬虫不列：关掉会让网站从搜索结果里消失。
import type { Db } from "../../auth/members";

export const uses = ["cite", "train", "unknown"] as const;
export type Use = (typeof uses)[number];

export const crawlers = [
    { agent: "OAI-SearchBot", vendor: "OpenAI", use: "cite" },
    { agent: "Claude-SearchBot", vendor: "Anthropic", use: "cite" },
    { agent: "PerplexityBot", vendor: "Perplexity", use: "cite" },
    { agent: "GPTBot", vendor: "OpenAI", use: "train" },
    { agent: "ClaudeBot", vendor: "Anthropic", use: "train" },
    { agent: "Google-Extended", vendor: "Google", use: "train" },
    { agent: "CCBot", vendor: "Common Crawl", use: "train" },
    { agent: "Bytespider", vendor: "字节跳动", use: "unknown" }
] as const satisfies { agent: string; vendor: string; use: Use }[];

export type Agent = (typeof crawlers)[number]["agent"];
export const agents = crawlers.map(({ agent }) => agent) as [Agent, ...Agent[]];

const optionName = "waao:blocked_crawlers";

/** 默认全部允许 */
export async function blockedCrawlers(db: Db): Promise<Agent[]> {
    const row = await db.selectFrom("options").select("value").where("name", "=", optionName).executeTakeFirst();
    const stored = row ? (JSON.parse(row.value) as string[]) : [];
    return agents.filter(agent => stored.includes(agent));
}

export async function blockCrawlers(db: Db, blocked: Agent[]) {
    const value = JSON.stringify(blocked);
    await db
        .insertInto("options")
        .values({ name: optionName, value })
        .onConflict(conflict => conflict.column("name").doUpdateSet({ value }))
        .execute();
}

export function robotsTxt(blocked: Agent[], siteUrl: string): string {
    return [
        "User-agent: *",
        "Allow: /",
        "Disallow: /_emdash/",
        // 分享图和结构化数据里的图在这下面，见 share-image.ts
        "Allow: /_emdash/api/media/file/",
        "",
        ...(blocked.length ? [...blocked.map(agent => `User-agent: ${agent}`), "Disallow: /", ""] : []),
        `Sitemap: ${siteUrl}/sitemap.xml`,
        ""
    ].join("\n");
}
