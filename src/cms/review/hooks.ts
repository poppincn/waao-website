// 内容有变动时：更新等着的审核，记一条操作。不管是在后台、网页上还是由代理改的，都会经过这里
import type { StorageCollection } from "emdash";
import type { Locale } from "../../i18n/locales";
import { record, type Target } from "../activity";
import { identity } from "../agents/identity";
import { compare, shortLabel, type Row } from "./diff";
import { isHome, liveOf, redirectOld } from "./moves";
import type { Person, StoredSubmission, Submission } from "./submissions";

export type Store = StorageCollection<Submission>;
export const storeOf = (ctx: { storage: Record<string, unknown> }) => ctx.storage.submissions as Store;

export const personOf = (user: { id: string; name: string | null }): Person => ({ id: user.id, name: user.name ?? "" });

interface ContentEvent {
    collection: string;
    content: Record<string, unknown>;
}

export async function pendingFor(store: Store, collection: string, entryId: string): Promise<StoredSubmission[]> {
    const { items } = await store.query({ where: { status: "pending", entryId }, limit: 100 });
    return items.flatMap(({ id, data }) => (data.collection === collection ? [{ ...data, id }] : []));
}

/** 发布、定时或删除之后，这篇内容等着的提交就有了结果，不管是在审核页还是在编辑页点的 */
export async function settle(
    ctx: { storage: Record<string, unknown> },
    collection: string,
    entryId: string,
    status: "approved" | "withdrawn",
    scheduledAt?: string
) {
    const store = storeOf(ctx);
    const user = identity.getStore()?.user;
    for (const { id, ...submission } of await pendingFor(store, collection, entryId))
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

/** 只能起草的代理和改动要先审核的同事，走到哪条发布的路都在这里停下 */
export const onlyDraft = () => {
    const now = identity.getStore();
    if (now?.agent && now.agent.level !== "publish")
        return { cancel: true as const, reason: "这个代理只能起草，请用 review__submit 提交审核。" };
    if (now?.reviewed)
        return { cancel: true as const, reason: "你的改动要先审核。请在编辑页右侧的「审核」里提交，通过后上线。" };
};

export const targetOf = ({ collection, content }: ContentEvent): Target => ({
    collection,
    entryId: String(content.id),
    locale: String(content.locale ?? ""),
    title: String((content.data as Row | undefined)?.title ?? content.slug ?? "")
});

/** 首页不能改地址。返回原因就是拦下 */
export async function keepHome({ collection, content }: ContentEvent) {
    const live = await liveOf(collection, String(content.id));
    if (isHome(collection, live) && content.slug !== live!.slug)
        return { cancel: true as const, reason: `首页的地址固定是 ${live!.slug}，改了网站会打不开。请改回来再发布。` };
}

export async function keepHomeOnline({ collection, content }: ContentEvent) {
    if (isHome(collection, await liveOf(collection, String(content.id))))
        return { cancel: true as const, reason: "首页不能下线，下线后网站会打不开。" };
}

// 发布之后就比不出改了哪几处、原来的地址是什么，删除之后就查不到标题，所以在动手之前先记下来
const noted = new Map<string, string>();
const note = (kind: "changes" | "title" | "slug", collection: string, id: string) => {
    const key = `${kind}:${collection}/${id}`;
    return {
        set: (text: string) => void noted.set(key, text),
        take: () => {
            const text = noted.get(key) ?? "";
            noted.delete(key);
            return text;
        }
    };
};

/** 这次发布改了哪几个区块、哪几栏。第一次上线的不用列 */
export async function noteChanges({ collection, content }: ContentEvent) {
    const emdash = identity.getStore()?.emdash;
    if (!emdash) return;
    const id = String(content.id);
    const before = await liveOf(collection, id);
    if (before?.published) note("slug", collection, id).set(before.slug);
    const result = await emdash.handleContentCompare(collection, id);
    const { live, draft } = (result.data ?? {}) as { live?: Row | null; draft?: Row | null };
    if (!live || !draft) return;
    const labels = compare(collection, live, draft).flatMap(({ label, changes }) =>
        label ? [label] : changes.map(change => shortLabel(change.label) || (change.kind === "order" ? "区块顺序" : ""))
    );
    note("changes", collection, id).set([...new Set(labels.filter(Boolean))].join("、"));
}

export const takeChanges = ({ collection, content }: ContentEvent) =>
    note("changes", collection, String(content.id)).take();

/** 上线之后，旧地址跳到新地址 */
export async function moved({ collection, content }: ContentEvent) {
    const id = String(content.id);
    if (collection !== "pages" && collection !== "posts") return;
    const before = note("slug", collection, id).take();
    await redirectOld(collection, content.locale as Locale, String(content.slug), before || undefined);
}

export async function noteTitle(collection: string, id: string) {
    const emdash = identity.getStore()?.emdash;
    const row = await emdash?.handleContentGetIncludingTrashed(collection, id);
    const item = (row?.data as { item?: { slug: string | null; data: Row } } | undefined)?.item;
    if (item) note("title", collection, id).set(String(item.data.title ?? item.slug ?? ""));
    // 首页不能删。原因由 src/cms/agents/gate.ts 告诉操作的人，这里只能说行不行
    if (isHome(collection, await liveOf(collection, id))) return false;
}

export const recordDelete = (collection: string, entryId: string, permanent: boolean) =>
    record(permanent ? "delete" : "trash", {
        collection,
        entryId,
        title: note("title", collection, entryId).take()
    });
