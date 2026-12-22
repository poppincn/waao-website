// 后台里官网自己加的三个页面：审核、代理、搜索与 AI。代理用 MCP 工具提交，同事在「审核」里处理。
// 「能不能发布」在 src/cms/agents/gate.ts 里先拦一次，这里的发布前检查是第二道：不管从哪条路走到发布都会经过
import { definePlugin, PluginRouteError } from "emdash";
import type { RouteContext, StorageCollection } from "emdash";
import { z } from "astro/zod";
import { listGrants, revoke, setLevel } from "../agents/grants";
import { identity } from "../agents/identity";
import { levels } from "../agents/policy";
import { production } from "../../lib/site-env";
import { groupTranslations, loadAll } from "../content";
import { check, missingLocales, type Issue } from "../discover/checks";
import { agents, blockCrawlers, blockedCrawlers, type Agent } from "../discover/crawlers";
import type { Person, StoredSubmission, Submission } from "./submissions";

const admin = 50;
const editor = 40;

type Store = StorageCollection<Submission>;
const storeOf = (ctx: { storage: Record<string, unknown> }) => ctx.storage.submissions as Store;

function current() {
    const now = identity.getStore();
    if (!now?.user || !now.emdash) throw PluginRouteError.unauthorized("需要登录");
    return { emdash: now.emdash, user: now.user, agent: now.agent };
}

const personOf = (user: { id: string; name: string | null }): Person => ({ id: user.id, name: user.name ?? "" });

async function pendingFor(store: Store, collection: string, entryId: string): Promise<StoredSubmission[]> {
    const { items } = await store.query({ where: { status: "pending", entryId }, limit: 100 });
    return items.flatMap(({ id, data }) => (data.collection === collection ? [{ ...data, id }] : []));
}

/** 发布、定时或删除之后，这篇内容等着的提交就有了结果，不管是在审核页还是在编辑页点的 */
async function settle(
    ctx: { storage: Record<string, unknown> },
    event: { collection: string; content: Record<string, unknown> },
    status: "approved" | "withdrawn",
    scheduledAt?: string
) {
    const store = storeOf(ctx);
    const user = identity.getStore()?.user;
    for (const { id, ...submission } of await pendingFor(store, event.collection, String(event.content.id)))
        await store.put(id, {
            ...submission,
            status,
            decision: {
                by: user ? personOf(user) : null,
                at: new Date().toISOString(),
                ...(scheduledAt ? { scheduledAt } : {})
            }
        });
}

const onlyDraft = () => {
    const agent = identity.getStore()?.agent;
    if (agent && agent.level !== "publish")
        return { cancel: true as const, reason: "这个代理只能起草，请用 review__submit 提交审核。" };
};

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

const crawlersInput = z.object({
    blocked: z.array(z.enum(agents)).describe("要拦下的爬虫，写完整的名单；空数组表示全部允许")
});

export interface CheckedEntry {
    collection: "pages" | "posts";
    id: string;
    locale: string;
    title: string;
    path: string;
    issues: Issue[];
}

/** 逐页检查已经上线的内容。同一内容的几种语言放在一组，缺的语言记在这一组第一条上；没有问题的只报个数 */
async function searchChecks(emdash: App.Locals["emdash"]): Promise<{ groups: CheckedEntry[][]; clean: number }> {
    const all = groupTranslations(await loadAll(emdash)).map(group => {
        const missing = missingLocales(group.map(({ locale }) => locale));
        return group.map(({ collection, id, locale, title, path, head, blocks, content }, index) => ({
            collection,
            id,
            locale,
            title,
            path,
            issues: [
                ...check({ title: head.title, description: head.description, noindex: head.noindex, blocks, content }),
                ...(index === 0 && missing.length ? [{ kind: "untranslated" as const, locales: missing }] : [])
            ]
        }));
    });
    const groups = all.filter(entries => entries.some(({ issues }) => issues.length));
    return { groups, clean: all.length - groups.length };
}

const withdrawInput = z.object({ id: z.string().describe("review__list 返回的提交 ID") });

export function createPlugin() {
    return definePlugin({
        id: "review",
        version: "1.0.0",
        capabilities: ["content:read", "hooks.content-policy:register"],
        // 界面由 astro.config.ts 里的 adminEntry 打包，这里再写一遍，后台才知道要显示这两个入口
        admin: {
            entry: "review",
            // 后台按路径开头判断当前入口，审核页放在根路径的话，打开代理页时它也会亮
            pages: [
                { path: "/submissions", label: "审核", icon: "list-checks" },
                { path: "/agents", label: "代理", icon: "robot" },
                { path: "/search", label: "搜索与 AI", icon: "globe" }
            ]
        },
        storage: { submissions: { indexes: ["status", "createdAt", ["status", "createdAt"], ["status", "entryId"]] } },
        hooks: {
            "content:beforePublish": async () => onlyDraft(),
            "content:beforeSchedule": async () => onlyDraft(),
            "content:beforeUnpublish": async () => onlyDraft(),
            "content:afterPublish": async (event, ctx) => settle(ctx, event, "approved"),
            "content:afterSchedule": async (event, ctx) =>
                settle(ctx, event, "approved", String(event.content.scheduledAt ?? "")),
            "content:afterDelete": async (event, ctx) =>
                settle(ctx, { collection: event.collection, content: { id: event.id } }, "withdrawn")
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
                        const [entry, compared] = await Promise.all([
                            emdash.handleContentGet(collection, id),
                            emdash.handleContentCompare(collection, id)
                        ]);
                        if (!entry.success || !compared.success)
                            throw PluginRouteError.notFound(`没有找到 ${collection}/${id}`);
                        const { item } = entry.data;
                        const title = String(item.data.title ?? item.slug ?? "");
                        if (item.status === "published" && !(compared.data as { hasChanges: boolean }).hasChanges)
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
                    }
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
                    const { items } = await storeOf(ctx).query({
                        ...(status ? { where: { status } } : {}),
                        orderBy: { createdAt: "desc" },
                        limit: 100
                    });
                    return { submissions: items.map(({ id, data }) => ({ ...data, id })) };
                }
            },
            withdraw: {
                permission: "content:create",
                input: withdrawInput,
                handler: async (ctx: RouteContext<z.infer<typeof withdrawInput>>) => {
                    const { user } = current();
                    const store = storeOf(ctx);
                    const row = await store.get(ctx.input.id);
                    if (!row) throw PluginRouteError.notFound("没有找到这次提交");
                    if (row.by.id !== user.id && user.role < editor)
                        throw PluginRouteError.forbidden("只能撤回自己提交的内容");
                    if (row.status !== "pending") throw PluginRouteError.conflict("这次提交已经处理过了");
                    await store.put(ctx.input.id, {
                        ...row,
                        status: "withdrawn",
                        decision: { by: personOf(user), at: new Date().toISOString() }
                    });
                    return { id: ctx.input.id, status: "withdrawn" };
                }
            },
            search: {
                permission: "content:read_drafts",
                handler: async () => {
                    const { emdash, user } = current();
                    const [blocked, checks] = await Promise.all([blockedCrawlers(emdash.db), searchChecks(emdash)]);
                    return { canEdit: user.role >= editor, indexable: production, blocked, ...checks };
                }
            },
            crawlers: {
                permission: "content:publish_any",
                input: crawlersInput,
                handler: async (ctx: RouteContext<{ blocked: Agent[] }>) => {
                    const { emdash } = current();
                    await blockCrawlers(emdash.db, ctx.input.blocked);
                    return { blocked: await blockedCrawlers(emdash.db) };
                }
            },
            // 以下几个只给后台页面用：代理的令牌调不到（见 allowsRest），也没有做成 MCP 工具
            return: {
                permission: "content:publish_any",
                input: z.object({ ids: z.array(z.string()).min(1).max(20), reason: z.string().trim().min(1).max(500) }),
                handler: async (ctx: RouteContext<{ ids: string[]; reason: string }>) => {
                    const { user } = current();
                    const store = storeOf(ctx);
                    const rows = await store.getMany(ctx.input.ids);
                    const decision = { by: personOf(user), at: new Date().toISOString(), reason: ctx.input.reason };
                    const waiting = [...rows].filter(([, row]) => row.status === "pending");
                    if (!waiting.length) throw PluginRouteError.conflict("这次提交已经处理过了");
                    await store.putMany(
                        waiting.map(([id, row]) => ({ id, data: { ...row, status: "returned", decision } }))
                    );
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
                    return { id, level };
                }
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
                withdraw: {
                    description: "撤回一次还没处理的提交。草稿会保留。",
                    route: "withdraw",
                    input: withdrawInput
                },
                search_checks: {
                    description:
                        "逐页检查已上线的内容：缺描述、标题或描述过长、图片没有替代文字、还没填的项目（unfilled，网站上不显示）、缺少的语言。clean 是没有问题的篇数，blocked 是现在被拦下的 AI 爬虫。",
                    route: "search",
                    input: z.object({})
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
