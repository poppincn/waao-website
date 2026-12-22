// 后台里官网自己加的几个页面：审核、操作记录、代理、搜索与 AI、访问统计。同事在编辑页里提交、代理用 MCP 工具提交，在「审核」里处理。
// 「能不能发布」在 src/cms/agents/gate.ts 里先拦一次，这里的发布前检查是第二道：不管从哪条路走到发布都会经过
import { definePlugin, PluginRouteError } from "emdash";
import type { RouteContext } from "emdash";
import { z } from "astro/zod";
import { actions, listActivity, peopleInActivity, record } from "../activity";
import { listGrants, revoke, setLevel } from "../agents/grants";
import { identity } from "../agents/identity";
import { levels } from "../agents/policy";
import { locales } from "../../i18n/locales";
import { production } from "../../lib/site-env";
import { audit } from "../discover/audit";
import { agents, blockCrawlers, blockedCrawlers, type Agent } from "../discover/crawlers";
import {
    askForReview,
    contentChanged,
    deliver,
    push,
    pushStatus,
    saveBaidu,
    saveWecom,
    testWecom,
    wecomStatus
} from "../outbound/outbox";
import { Refusal } from "../outbound/refusal";
import { engines } from "../outbound/search-engines";
import { loadVisits, ranges } from "../visits/visits";
import {
    noteChanges,
    noteTitle,
    onlyDraft,
    keepHome,
    keepHomeOnline,
    moved,
    pendingFor,
    personOf,
    recordDelete,
    settle,
    storeOf,
    takeChanges,
    targetOf
} from "./hooks";
import { listMembers, setNeedsReview } from "./members";
import type { StoredSubmission } from "./submissions";

const admin = 50;
const editor = 40;

function current() {
    const now = identity.getStore();
    if (!now?.user || !now.emdash) throw PluginRouteError.unauthorized("需要登录");
    const canPublish = now.user.role >= editor && !now.reviewed && (!now.agent || now.agent.level === "publish");
    return { emdash: now.emdash, user: now.user, agent: now.agent, canPublish };
}

/** 退回、改开关这些会影响别人或线上的，改动要先审核的同事不能做 */
function publisher() {
    const now = current();
    if (!now.canPublish) throw PluginRouteError.forbidden("你的改动要先审核，请让能发布的同事处理。");
    return now;
}

const submitInput = z.object({
    items: z
        .array(
            z.object({
                collection: z.enum(["pages", "posts"]).describe("pages 是页面，posts 是文章"),
                id: z.string().describe("内容的 ID")
            })
        )
        .min(1)
        .max(20)
        .describe("这次要一起审核的内容。同一处改动涉及几种语言时放在一起提交"),
    note: z.string().trim().min(1).max(500).describe("给审核同事看的说明：改了什么、为什么改，一两句话")
});

const listInput = z.object({
    status: z
        .enum(["pending", "approved", "returned", "withdrawn"])
        .optional()
        .describe("pending 待审核，approved 已通过，returned 已退回，withdrawn 已撤回；不填返回全部")
});

const activityInput = z.object({
    userId: z.string().optional().describe("只看这个人的"),
    entryId: z.string().optional().describe("只看这一篇内容的"),
    actions: z.array(z.enum(actions)).min(1).optional().describe("只看这几种操作"),
    before: z.string().regex(/^\d+$/).optional().describe("往前翻页：上一页最后一条的 id")
});

const visitsInput = z.object({
    days: z.literal(ranges).default(30).describe("最近多少天，含今天")
});

const entryInput = z.object({ collection: z.enum(["pages", "posts"]), id: z.string() });
const locateInput = z.object({ collection: z.enum(["pages", "posts"]), slug: z.string(), locale: z.enum(locales) });

const crawlersInput = z.object({
    blocked: z.array(z.enum(agents)).describe("要拦下的爬虫，写完整的名单；空数组表示全部允许")
});

type Emdash = App.Locals["emdash"];

/** 有没有还没上线的改动。从没上线过的，整篇都算 */
async function hasDraft(emdash: Emdash, collection: string, id: string, status: string): Promise<boolean> {
    if (status !== "published") return true;
    const compared = await emdash.handleContentCompare(collection, id);
    return compared.success && (compared.data as { hasChanges: boolean }).hasChanges;
}

interface Translation {
    id: string;
    locale: string | null;
    status: string;
}

// 粘贴来的地址；null 是停用
const addressInput = z.object({ address: z.string().trim().min(1).max(500).nullable() });
type AddressInput = z.infer<typeof addressInput>;

/** 对方没有接受时，把原因告诉正在操作的人 */
async function attempt<T>(work: () => Promise<T>): Promise<T> {
    try {
        return await work();
    } catch (error) {
        if (error instanceof Refusal) throw new PluginRouteError(error.reason, error.detail, 422);
        throw error;
    }
}

const withdrawInput = z.object({ id: z.string().describe("review__list 返回的提交 ID") });

export function createPlugin() {
    return definePlugin({
        id: "review",
        version: "1.0.0",
        capabilities: ["content:read", "media:read", "hooks.content-policy:register"],
        // 界面由 astro.config.ts 里的 adminEntry 打包，这里再写一遍，后台才知道要显示这两个入口
        admin: {
            entry: "review",
            // 后台按路径开头判断当前入口，审核页放在根路径的话，打开代理页时它也会亮
            pages: [
                { path: "/submissions", label: "审核", icon: "list-checks" },
                { path: "/activity", label: "操作记录", icon: "clock-counter-clockwise" },
                { path: "/agents", label: "代理", icon: "robot" },
                { path: "/search", label: "搜索与 AI", icon: "globe" },
                { path: "/visits", label: "访问统计", icon: "chart-bar" },
                { path: "/guide", label: "使用说明", icon: "question" }
            ],
            widgets: [{ id: "waiting", title: "审核", size: "third" }],
            // 写在这里，存进数据库时才会加密。EmDash 会按它自动生成一页设置，那一页不检查填的对不对，所以指到自己的页面去填
            settingsSchema: {
                wecomKey: {
                    type: "secret",
                    label: "企业微信通知",
                    description: "请在「审核」页的「企业微信通知」里设置"
                },
                baiduToken: {
                    type: "secret",
                    label: "百度推送",
                    description: "请在「搜索与 AI」页的「推送给搜索引擎」里设置"
                },
                baiduSite: { type: "string", label: "百度推送的网站", description: "随百度推送一起设置" }
            }
        },
        storage: { submissions: { indexes: ["status", "createdAt", ["status", "createdAt"], ["status", "entryId"]] } },
        hooks: {
            "content:beforePublish": async event => onlyDraft() ?? (await keepHome(event)) ?? noteChanges(event),
            "content:beforeSchedule": async event => onlyDraft() ?? (await keepHome(event)) ?? noteChanges(event),
            "content:beforeUnpublish": async event => onlyDraft() ?? keepHomeOnline(event),
            "content:beforeDelete": async ({ collection, id }) => noteTitle(collection, id),
            "content:afterSave": async event => record(event.isNew ? "create" : "save", targetOf(event)),
            "content:afterPublish": async (event, ctx) => {
                await settle(ctx, event.collection, String(event.content.id), "approved");
                await record("publish", { ...targetOf(event), detail: takeChanges(event) });
                await moved(event);
                await contentChanged(ctx);
            },
            "content:afterSchedule": async (event, ctx) => {
                const at = String(event.content.scheduledAt ?? "");
                await settle(ctx, event.collection, String(event.content.id), "approved", at);
                await record("schedule", { ...targetOf(event), detail: takeChanges(event) });
            },
            "content:afterUnschedule": async event => record("unschedule", targetOf(event)),
            "content:afterUnpublish": async (event, ctx) => {
                await record("unpublish", targetOf(event));
                await contentChanged(ctx);
            },
            "content:afterRestore": async event => record("restore", targetOf(event)),
            "content:afterDelete": async ({ collection, id, permanent }, ctx) => {
                await settle(ctx, collection, id, "withdrawn");
                await recordDelete(collection, id, permanent);
                await contentChanged(ctx);
            },
            "media:afterUpload": async ({ media }) => record("media-add", { title: media.filename }),
            cron: { handler: deliver, timeout: 60_000 }
        },
        routes: {
            submit: {
                permission: "content:create",
                input: submitInput,
                handler: async (ctx: RouteContext<z.infer<typeof submitInput>>) => {
                    const { emdash, user, agent } = current();
                    const store = storeOf(ctx);
                    const batch = crypto.randomUUID();
                    const createdAt = new Date().toISOString();
                    const grant = agent && (await listGrants(emdash.db)).find(item => item.id === agent.id);
                    const rows: StoredSubmission[] = [];
                    // 先全部检查完再写，不留下只提交了一半的
                    for (const { collection, id } of ctx.input.items) {
                        const entry = await emdash.handleContentGet(collection, id);
                        if (!entry.success) throw PluginRouteError.notFound(`没有找到 ${collection}/${id}`);
                        const { item } = entry.data;
                        const title = String(item.data.title ?? item.slug ?? "");
                        if (!(await hasDraft(emdash, collection, item.id, item.status)))
                            throw PluginRouteError.badRequest(`《${title}》没有还没上线的改动，不用提交。`);
                        rows.push({
                            id: crypto.randomUUID(),
                            batch,
                            note: ctx.input.note,
                            collection,
                            entryId: item.id,
                            locale: item.locale ?? "",
                            title,
                            revision: item.draftRevisionId ?? null,
                            by: personOf(user),
                            agent: grant ? { id: grant.id, name: grant.name } : null,
                            createdAt,
                            status: "pending",
                            decision: null
                        });
                    }
                    for (const { id, ...row } of rows) {
                        // 同一篇内容再次提交，以新的为准
                        const older = await pendingFor(store, row.collection, row.entryId);
                        if (older.length) await store.deleteMany(older.map(item => item.id));
                        await store.put(id, row);
                        await record("submit", { ...row, detail: row.note });
                    }
                    await askForReview(
                        ctx,
                        rows.map(({ id }) => id)
                    );
                    return {
                        submissions: rows.map(({ id, title, locale }) => ({ id, title, locale })),
                        // 代理可以把这个地址发给要审核的同事
                        reviewUrl: ctx.url(`/_emdash/admin/plugins/review/submissions?batch=${batch}`)
                    };
                }
            },
            list: {
                permission: "content:read_drafts",
                input: listInput,
                handler: async (ctx: RouteContext<z.infer<typeof listInput>>) => {
                    const { status } = ctx.input;
                    const { user, canPublish } = current();
                    const { items } = await storeOf(ctx).query({
                        ...(status ? { where: { status } } : {}),
                        orderBy: { createdAt: "desc" },
                        limit: 100
                    });
                    return {
                        me: user.id,
                        canPublish,
                        isAdmin: user.role >= admin,
                        submissions: items.map(({ id, data }) => ({ ...data, id }))
                    };
                }
            },
            activity: {
                permission: "content:read_drafts",
                input: activityInput,
                handler: async (ctx: RouteContext<z.infer<typeof activityInput>>) => {
                    const { user } = current();
                    const all = user.role >= editor;
                    const [page, people] = await Promise.all([
                        // 贡献者和作者只看自己的；看某一篇的记录时不限
                        listActivity(all || ctx.input.entryId ? ctx.input : { ...ctx.input, userId: user.id }),
                        all && !ctx.input.before && !ctx.input.entryId ? peopleInActivity() : []
                    ]);
                    return { ...page, people };
                }
            },
            // 编辑页右侧「审核」一栏要的：这一篇的审核进行到哪一步，其他语言有没有也改了的
            entry: {
                permission: "content:read_drafts",
                input: entryInput,
                handler: async (ctx: RouteContext<z.infer<typeof entryInput>>) => {
                    const { collection, id } = ctx.input;
                    const { emdash, user, canPublish } = current();
                    const store = storeOf(ctx);
                    const [group, { items }] = await Promise.all([
                        emdash.handleContentTranslations(collection, id),
                        store.query({ where: { entryId: id }, orderBy: { createdAt: "desc" }, limit: 1 })
                    ]);
                    if (!group.success) throw PluginRouteError.notFound("没有找到这篇内容");
                    const { translations } = group.data as { translations: Translation[] };
                    const drafts = await Promise.all(
                        translations.map(async item => {
                            const changed = await hasDraft(emdash, collection, item.id, item.status);
                            const waiting = changed && (await pendingFor(store, collection, item.id)).length > 0;
                            return { id: item.id, locale: item.locale ?? "", changed, waiting };
                        })
                    );
                    const [last] = items;
                    return {
                        me: user.id,
                        canPublish,
                        last: last ? { ...last.data, id: last.id } : null,
                        drafts
                    };
                }
            },
            // 网页上点「编辑此页」带来的是地址。后台自己的接口认不出带斜杠的地址，所以经过这里
            locate: {
                permission: "content:read_drafts",
                input: locateInput,
                handler: async (ctx: RouteContext<z.infer<typeof locateInput>>) => {
                    const { collection, slug, locale } = ctx.input;
                    const entry = await current().emdash.handleContentGet(collection, slug, locale);
                    if (!entry.success) throw PluginRouteError.notFound("没有找到这一页");
                    return { id: entry.data.item.id };
                }
            },
            withdraw: {
                permission: "content:create",
                input: withdrawInput,
                handler: async (ctx: RouteContext<z.infer<typeof withdrawInput>>) => {
                    const { user, canPublish } = current();
                    const store = storeOf(ctx);
                    const row = await store.get(ctx.input.id);
                    if (!row) throw PluginRouteError.notFound("没有找到这次提交");
                    if (row.by.id !== user.id && !canPublish)
                        throw PluginRouteError.forbidden("只能撤回自己提交的内容");
                    if (row.status !== "pending") throw PluginRouteError.conflict("这次提交已经处理过了");
                    await store.put(ctx.input.id, {
                        ...row,
                        status: "withdrawn",
                        decision: { by: personOf(user), at: new Date().toISOString() }
                    });
                    await record("withdraw", row);
                    return { id: ctx.input.id, status: "withdrawn" };
                }
            },
            search: {
                permission: "content:read_drafts",
                handler: async () => {
                    const { emdash, canPublish } = current();
                    const [blocked, checks] = await Promise.all([blockedCrawlers(emdash.db), audit(emdash)]);
                    return { canEdit: canPublish, indexable: production, blocked, ...checks };
                }
            },
            visits: {
                permission: "content:read_drafts",
                input: visitsInput,
                handler: (ctx: RouteContext<z.output<typeof visitsInput>>) => loadVisits(ctx.input.days)
            },
            crawlers: {
                permission: "content:publish_any",
                input: crawlersInput,
                handler: async (ctx: RouteContext<{ blocked: Agent[] }>) => {
                    const { emdash } = publisher();
                    await blockCrawlers(emdash.db, ctx.input.blocked);
                    await record("crawlers", { detail: ctx.input.blocked.join("、") });
                    return { blocked: await blockedCrawlers(emdash.db) };
                }
            },
            members: {
                permission: "users:read",
                handler: async () => ({ members: await listMembers(current().emdash.db) })
            },
            "members/review": {
                permission: "users:manage",
                input: z.object({ id: z.string(), reviewed: z.boolean() }),
                handler: async (ctx: RouteContext<{ id: string; reviewed: boolean }>) => {
                    const { emdash, user } = current();
                    const { id, reviewed } = ctx.input;
                    const member = (await listMembers(emdash.db)).find(item => item.id === id);
                    if (!member) throw PluginRouteError.notFound("没有找到这位同事");
                    // 至少要有人能审核
                    if (id === user.id || member.role >= admin)
                        throw PluginRouteError.badRequest("管理员的改动不用审核。");
                    await setNeedsReview(emdash.db, id, reviewed);
                    await record("member-review", { title: member.name, detail: reviewed ? "on" : "off" });
                    return { id, reviewed };
                }
            },
            // 以下几个只给后台页面用：代理的令牌调不到（见 allowsRest），也没有做成 MCP 工具
            return: {
                permission: "content:publish_any",
                input: z.object({ ids: z.array(z.string()).min(1).max(20), reason: z.string().trim().min(1).max(500) }),
                handler: async (ctx: RouteContext<{ ids: string[]; reason: string }>) => {
                    const { user } = publisher();
                    const store = storeOf(ctx);
                    const rows = await store.getMany(ctx.input.ids);
                    const decision = { by: personOf(user), at: new Date().toISOString(), reason: ctx.input.reason };
                    const waiting = [...rows].filter(([, row]) => row.status === "pending");
                    if (!waiting.length) throw PluginRouteError.conflict("这次提交已经处理过了");
                    await store.putMany(
                        waiting.map(([id, row]) => ({ id, data: { ...row, status: "returned", decision } }))
                    );
                    for (const [, row] of waiting) await record("return", { ...row, detail: ctx.input.reason });
                    return { returned: waiting.length };
                }
            },
            agents: {
                permission: "content:read_drafts",
                handler: async () => {
                    const { emdash, user } = current();
                    const all = await listGrants(emdash.db);
                    const isAdmin = user.role >= admin;
                    return {
                        isAdmin,
                        me: user.id,
                        agents: isAdmin ? all : all.filter(item => item.owner.id === user.id)
                    };
                }
            },
            "agents/level": {
                permission: "content:read_drafts",
                input: z.object({ id: z.string(), level: z.enum(levels) }),
                handler: async (ctx: RouteContext<{ id: string; level: (typeof levels)[number] }>) => {
                    const { emdash, user } = current();
                    const { id, level } = ctx.input;
                    const target = (await listGrants(emdash.db)).find(item => item.id === id);
                    if (!target) throw PluginRouteError.notFound("这个代理已经断开");
                    if (user.role < admin && (target.owner.id !== user.id || level === "publish"))
                        throw PluginRouteError.forbidden("只有管理员能让代理直接发布");
                    await setLevel(emdash.db, id, level);
                    await record("agent-level", { title: target.name, detail: level });
                    return { id, level };
                }
            },
            wecom: { permission: "plugins:manage", handler: wecomStatus },
            "wecom/save": {
                permission: "plugins:manage",
                input: addressInput,
                handler: (ctx: RouteContext<AddressInput>) =>
                    attempt(async () => {
                        await saveWecom(ctx, ctx.input.address);
                        await record("settings", { detail: ctx.input.address ? "wecom-on" : "wecom-off" });
                        return wecomStatus(ctx);
                    })
            },
            "wecom/test": {
                permission: "plugins:manage",
                input: z.object({}),
                handler: ctx =>
                    attempt(async () => {
                        await testWecom(ctx);
                        return wecomStatus(ctx);
                    })
            },
            push: {
                permission: "content:read_drafts",
                handler: async ctx => {
                    const { user, canPublish } = current();
                    return { ...(await pushStatus(ctx)), canPublish, isAdmin: user.role >= admin };
                }
            },
            "push/now": {
                permission: "content:publish_any",
                input: z.object({}),
                handler: async ctx => {
                    publisher();
                    // 没成功的原因记在各自的结果里
                    await Promise.allSettled(engines.map(engine => push(ctx, engine)));
                    return {};
                }
            },
            "push/baidu": {
                permission: "plugins:manage",
                input: addressInput,
                handler: (ctx: RouteContext<AddressInput>) =>
                    attempt(async () => {
                        await saveBaidu(ctx, ctx.input.address);
                        await record("settings", { detail: ctx.input.address ? "baidu-on" : "baidu-off" });
                        return {};
                    })
            },
            "agents/revoke": {
                permission: "content:read_drafts",
                input: z.object({ id: z.string() }),
                handler: async (ctx: RouteContext<{ id: string }>) => {
                    const { emdash, user } = current();
                    const target = (await listGrants(emdash.db)).find(item => item.id === ctx.input.id);
                    if (!target) return { id: ctx.input.id };
                    if (user.role < admin && target.owner.id !== user.id)
                        throw PluginRouteError.forbidden("只能断开自己授权的代理");
                    await revoke(emdash.db, ctx.input.id);
                    await record("agent-revoke", { title: target.name });
                    return { id: ctx.input.id };
                }
            }
        },
        mcp: {
            tools: {
                submit: {
                    description:
                        "把改好的草稿提交给同事审核，通过后才会上线。页面和文章都用它。同一篇内容再次提交会替换上一次还没处理的提交。",
                    route: "submit",
                    input: submitInput
                },
                list: {
                    description: "查看提交审核的结果。退回的在 decision.reason 里写明原因，按原因改好后再提交一次。",
                    route: "list",
                    input: listInput
                },
                activity: {
                    description:
                        "查看操作记录：谁在什么时候改了、提交了、发布了什么，从新到旧，一次 50 条。who 为空的是到时间自动发布的。",
                    route: "activity",
                    input: activityInput
                },
                withdraw: {
                    description: "撤回一次还没处理的提交。草稿会保留。",
                    route: "withdraw",
                    input: withdrawInput
                },
                search_checks: {
                    description:
                        "逐页检查已上线的内容：缺描述、标题或描述过长、图片没有替代文本、还没填的项目（unfilled，网站上不显示）、打不开的站内链接（links-broken）、指向旧地址的链接（links-moved）、和别的页面重复的标题或描述、简体中文改过之后没跟上的译文（outdated）、缺少的语言。clean 是没有问题的篇数，blocked 是现在被拦下的 AI 爬虫。",
                    route: "search",
                    input: z.object({})
                },
                visits: {
                    description:
                        "查看访问统计：每天的浏览量和来访次数、哪些页面看得最多、从哪里来、哪些搜索引擎和 AI 的爬虫读过网站。totals.fromAi 是从 ChatGPT、豆包等 AI 应用点过来的次数，before 是往前同样长的一段（还没有数据时为空）。只有次数，没有访客的个人信息。",
                    route: "visits",
                    input: visitsInput
                },
                set_crawlers: {
                    description:
                        "设置拦下哪些 AI 公司的爬虫，马上对线上生效。用于搜索的（OAI-SearchBot、Claude-SearchBot、PerplexityBot）拦下后，对应的 AI 搜索不再引用官网。先征得用户同意。",
                    route: "crawlers",
                    input: crawlersInput
                }
            }
        }
    });
}
