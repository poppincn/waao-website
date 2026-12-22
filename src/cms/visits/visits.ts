// 访问统计：每天每一页看了多少次、从哪里来、哪些爬虫读过。
// 只累加次数：不写 Cookie，不存 IP，也不区分是谁，所以不用弹同意框
import { getDb } from "emdash/runtime";
import { sql, type Kysely } from "kysely";
import { defaultLocale, locales, type Locale } from "../../i18n/locales";
import { articlePath, articlesPath, pagePath } from "../content";
import { own } from "../tables";
import { aiSources, robotOf, sourceOf, type Arrival } from "./sources";

type Kind = "view" | "visit" | "robot";

// 按北京时间分天
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date());

// 先在内存里累加，隔一会儿写一次库：发布或重启最多丢掉这几秒的数字
const flushAfter = 10_000;
const counts = new Map<string, number>();
let timer: NodeJS.Timeout | undefined;

function add(kind: Kind, path: string, source = "") {
    const key = JSON.stringify([today(), kind, source, path]);
    // 有人拿大量编造的来源来刷时，不让内存一直涨
    if (counts.size >= 5000 && !counts.has(key)) return;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    timer ??= setTimeout(() => {
        timer = undefined;
        flush().catch(error => console.error("[访问统计] 没写进数据库：", error));
    }, flushAfter);
}

async function flush() {
    const rows = [...counts].map(([key, count]) => {
        const [day, kind, source, path] = JSON.parse(key) as [string, Kind, string, string];
        return { day, kind, source, path, count };
    });
    counts.clear();
    await own(await getDb())
        .insertInto("waao_visits")
        .values(rows)
        .onConflict(conflict =>
            conflict
                .columns(["day", "kind", "source", "path"])
                .doUpdateSet({ count: sql`waao_visits.count + excluded.count` })
        )
        .execute();
}

type Titles = Map<string, { title: string; locale: Locale }>;

// 网站上有哪些地址。统计只认这些：别人随便发来的地址不记，免得表里堆满乱七八糟的东西
async function loadTitles(): Promise<Titles> {
    const db = (await getDb()) as unknown as Kysely<
        Record<"ec_pages" | "ec_posts", { slug: string | null; locale: Locale; title: string | null; status: string }>
    >;
    const read = (table: "ec_pages" | "ec_posts") =>
        db.selectFrom(table).select(["slug", "locale", "title"]).where("status", "=", "published").execute();
    const [pages, posts] = await Promise.all([read("ec_pages"), read("ec_posts")]);
    return new Map([
        ...locales.map(locale => [articlesPath(locale), { title: "", locale }] as const),
        ...pages.map(
            row => [pagePath(row.locale, row.slug ?? ""), { title: row.title ?? "", locale: row.locale }] as const
        ),
        ...posts.map(
            row => [articlePath(row.locale, row.slug ?? ""), { title: row.title ?? "", locale: row.locale }] as const
        )
    ]);
}

let titles: { at: number; value: Promise<Titles> } | undefined;
function knownPaths(): Promise<Titles> {
    if (!titles || Date.now() - titles.at > 60_000) {
        const value = loadTitles();
        value.catch(() => (titles = undefined));
        titles = { at: Date.now(), value };
    }
    return titles.value;
}

// 文章的分类页算在文章列表里
const normalize = (path: string) => path.replace(/\/category\/[^/]+$/, "");

/** 有人打开了一页。arrival 只有从别处过来的第一页才有 */
export async function countView(path: string, arrival?: Arrival) {
    const known = normalize(path);
    if (!(await knownPaths()).has(known)) return;
    add("view", known);
    if (arrival) add("visit", known, sourceOf(arrival));
}

/** 爬虫读了一页 */
export async function countRobot(path: string, userAgent: string) {
    const robot = robotOf(userAgent);
    if (!robot) return;
    const known = normalize(path);
    if ((await knownPaths()).has(known)) add("robot", known, robot);
}

export const ranges = [7, 30, 90] as const;

export interface Visits {
    days: { day: string; views: number; visits: number }[];
    totals: Totals;
    // 往前同样长的一段；那时还没开始统计就没有
    before: Totals | null;
    pages: { path: string; title: string; locale: Locale; views: number }[];
    sources: { source: string; visits: number }[];
    robots: { robot: string; pages: number; reads: number }[];
}

interface Totals {
    views: number;
    visits: number;
    // 从 AI 应用点过来的
    fromAi: number;
    robots: number;
}

export async function loadVisits(days: number): Promise<Visits> {
    const db = own(await getDb());
    const end = today();
    const dayAt = (back: number) => new Date(Date.parse(end) - back * 86_400_000).toISOString().slice(0, 10);
    const start = dayAt(days - 1);
    const count = sql<number>`sum(count)::int`;
    const totalsOf = async (from: string, to: string): Promise<Totals> => {
        const rows = await db
            .selectFrom("waao_visits")
            .select(["kind", sql<boolean>`source = any(${aiSources})`.as("ai"), count.as("count")])
            .where("day", ">=", from)
            .where("day", "<=", to)
            .groupBy(["kind", "ai"])
            .execute();
        const sum = (kind: Kind, ai?: boolean) =>
            rows
                .filter(row => row.kind === kind && (ai === undefined || row.ai === ai))
                .reduce((total, row) => total + row.count, 0);
        return { views: sum("view"), visits: sum("visit"), fromAi: sum("visit", true), robots: sum("robot") };
    };
    const within = db.selectFrom("waao_visits").where("day", ">=", start);
    const [known, first, totals, before, daily, pages, sources, robots] = await Promise.all([
        loadTitles(),
        db
            .selectFrom("waao_visits")
            .select(sql<string | null>`min(day)::text`.as("day"))
            .executeTakeFirst(),
        totalsOf(start, end),
        totalsOf(dayAt(days * 2 - 1), dayAt(days)),
        within
            .select([sql<string>`day::text`.as("date"), "kind", count.as("count")])
            .where("kind", "!=", "robot")
            .groupBy(["day", "kind"])
            .execute(),
        within
            .select(["path", count.as("views")])
            .where("kind", "=", "view")
            .groupBy("path")
            .orderBy("views", "desc")
            .limit(20)
            .execute(),
        within
            .select(["source", count.as("visits")])
            .where("kind", "=", "visit")
            .groupBy("source")
            .orderBy("visits", "desc")
            .limit(20)
            .execute(),
        within
            .select(["source as robot", count.as("reads"), sql<number>`count(distinct path)::int`.as("pages")])
            .where("kind", "=", "robot")
            .groupBy("source")
            .orderBy("reads", "desc")
            .execute()
    ]);
    const on = (day: string, kind: Kind) => daily.find(row => row.date === day && row.kind === kind)?.count ?? 0;
    return {
        days: Array.from({ length: days }, (_, index) => dayAt(days - 1 - index)).map(day => ({
            day,
            views: on(day, "view"),
            visits: on(day, "visit")
        })),
        totals,
        before: first?.day && first.day <= dayAt(days * 2 - 1) ? before : null,
        pages: pages.map(({ path, views }) => ({
            path,
            views,
            ...(known.get(path) ?? { title: "", locale: defaultLocale })
        })),
        sources,
        robots
    };
}
