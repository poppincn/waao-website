import { useMemo, useState } from "react";
import { localeInfo, locales, type Locale } from "../../../i18n/locales";
import { compare, without, type Group, type Row } from "../diff";
import type { StoredSubmission } from "../submissions";
import { call, messageOf, review, useLoad } from "./api";
import css from "./admin.module.css";
import ChangeCard from "./ChangeCard";
import { ago, formatTime, t } from "./strings";
import { Button, Dialog, Failed, Loading, Notice, PageHeader } from "./ui";

// EmDash 的角色：编辑及以上可以发布任何人的内容
const editor = 40;

interface Item {
    id: string;
    data: Row;
    slug: string | null;
    status: string;
    draftRevisionId: string | null;
}

interface Entry {
    submission: StoredSubmission;
    // 内容已经删除时为空
    current: { item: Item; rev: string; draft: Row; groups: Group[]; fresh: boolean } | null;
}

type Batch = [StoredSubmission, ...StoredSubmission[]];

function batchesOf(submissions: StoredSubmission[]): Batch[] {
    const batches = new Map<string, Batch>();
    for (const submission of submissions) {
        const batch = batches.get(submission.batch);
        if (batch) batch.push(submission);
        else batches.set(submission.batch, [submission]);
    }
    // 几种语言一起提交时，按网站的语言顺序排
    for (const batch of batches.values())
        batch.sort((a, b) => locales.indexOf(a.locale as Locale) - locales.indexOf(b.locale as Locale));
    return [...batches.values()];
}

async function loadEntry(submission: StoredSubmission): Promise<Entry> {
    const path = `content/${submission.collection}/${submission.entryId}`;
    try {
        // 先取 _rev 再取内容：中间有人改过的话，发布时会报冲突，不会把没看过的内容发出去
        const { item, _rev: rev } = await call<{ item: Item; _rev: string }>("GET", path);
        const { live, draft } = await call<{ live: Row | null; draft: Row | null }>("GET", `${path}/compare`);
        const fresh = item.status !== "published";
        // 从没上线、也没再改过的内容没有单独的草稿，正文就在内容本身
        const current = draft ?? live ?? { ...item.data, _slug: item.slug };
        return {
            submission,
            current: {
                item,
                rev,
                draft: current,
                groups: compare(submission.collection, fresh ? null : live, current),
                fresh
            }
        };
    } catch (error) {
        const list = await review<{ submissions: StoredSubmission[] }>("list", { status: "pending" });
        if (list.submissions.some(item => item.id === submission.id)) throw error;
        return { submission, current: null };
    }
}

const authorOf = ({ agent, by }: StoredSubmission) => (agent ? t.via(agent.name || t.unnamed, by.name) : by.name);
const languageOf = (submission: StoredSubmission) => localeInfo[submission.locale as Locale]?.name ?? submission.locale;

/** 没有要去掉的就直接发布；有的话先把草稿改成剩下的内容 */
async function publish({ submission, current }: Entry, rejected: ReadonlySet<string>, scheduledAt?: string) {
    if (!current) return;
    const path = `content/${submission.collection}/${submission.entryId}`;
    let { rev } = current;
    if (current.groups.some(group => group.changes.some(change => rejected.has(change.id)))) {
        const { _slug: slug, ...data } = without(current.draft, current.groups, rejected);
        const saved = await call<{ _rev: string }>("PUT", path, { data, _rev: rev, ...(slug ? { slug } : {}) });
        rev = saved._rev;
    }
    await call("POST", `${path}/${scheduledAt ? "schedule" : "publish"}`, {
        _rev: rev,
        ...(scheduledAt ? { scheduledAt } : {})
    });
}

async function openPreview({ collection, entryId }: StoredSubmission) {
    // 先开窗口再取地址：等取到了再开，会被浏览器当成弹窗拦下
    const page = window.open("", "_blank");
    const { url } = await call<{ url: string }>("POST", `content/${collection}/${entryId}/preview-url`, {});
    if (page) page.location.href = url;
}

function EntryView({
    entry,
    rejected,
    onToggle
}: {
    entry: Entry;
    rejected: ReadonlySet<string>;
    onToggle?: (id: string) => void;
}) {
    const { submission, current } = entry;
    return (
        <article className={css.entry}>
            <header>
                <h3>{submission.title}</h3>
                <span className={css.badge}>{languageOf(submission)}</span>
                {current?.fresh && <span className={css.badge}>{t.newEntry}</span>}
                <nav>
                    <Button onClick={() => void openPreview(submission)}>{t.preview}</Button>
                    <a
                        className={`${css.button} ${css.secondary}`}
                        href={`/_emdash/admin/content/${submission.collection}/${submission.entryId}`}
                    >
                        {t.edit}
                    </a>
                </nav>
            </header>
            {!current && <Notice>{t.gone}</Notice>}
            {current && current.item.draftRevisionId !== submission.revision && <Notice>{t.changedSince}</Notice>}
            {current && !current.groups.length && <Notice>{t.noChanges}</Notice>}
            {current?.groups.map(group => (
                <div key={group.key} className={css.group}>
                    {group.label && <h4>{group.label}</h4>}
                    {group.changes.map(change => (
                        <ChangeCard
                            key={change.id}
                            change={change}
                            fresh={current.fresh}
                            rejected={rejected.has(change.id)}
                            onToggle={onToggle && !current.fresh ? () => onToggle(change.id) : undefined}
                        />
                    ))}
                </div>
            ))}
        </article>
    );
}

function Pending({
    batch,
    canPublish,
    me,
    onDone
}: {
    batch: Batch;
    canPublish: boolean;
    me: string;
    onDone: () => void;
}) {
    const { data: entries, error, reload } = useLoad(batch[0].batch, () => Promise.all(batch.map(loadEntry)));
    const [rejected, setRejected] = useState<Record<string, ReadonlySet<string>>>({});
    const [dialog, setDialog] = useState<"return" | "schedule">();
    const [reason, setReason] = useState("");
    const [time, setTime] = useState("");
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string>();
    if (error !== null) return <Failed error={error} retry={reload} />;
    if (!entries) return <Loading />;

    const rejectedIn = ({ submission }: Entry) => rejected[submission.id] ?? new Set<string>();
    // 每一处都去掉了的、已经删除的，没有东西可发布
    const changesIn = (entry: Entry) => entry.current?.groups.flatMap(group => group.changes) ?? [];
    const publishable = entries.filter(
        entry => entry.current?.fresh || changesIn(entry).some(change => !rejectedIn(entry).has(change.id))
    );
    // 新内容整篇都是新的，不按处数
    const edited = entries
        .filter(entry => entry.current && !entry.current.fresh)
        .flatMap(entry => changesIn(entry).map(change => rejectedIn(entry).has(change.id)));
    const toggle = (entry: Entry, id: string) => {
        const next = new Set(rejectedIn(entry));
        if (!next.delete(id)) next.add(id);
        setRejected({ ...rejected, [entry.submission.id]: next });
    };
    const approve = async (scheduledAt?: string) => {
        // 一篇一篇发，某一篇没成时前面的已经上线，重新加载后只剩没成的
        for (const entry of publishable) await publish(entry, rejectedIn(entry), scheduledAt);
        onDone();
    };
    const run = (task: () => Promise<unknown>) => {
        setBusy(true);
        setProblem(undefined);
        task()
            .catch((failure: unknown) => {
                setProblem(messageOf(failure));
                return reload();
            })
            .finally(() => setBusy(false));
    };
    const mine = batch[0].by.id === me;
    return (
        <>
            {entries.map(entry => (
                <EntryView
                    key={entry.submission.id}
                    entry={entry}
                    rejected={rejectedIn(entry)}
                    onToggle={canPublish ? id => toggle(entry, id) : undefined}
                />
            ))}
            <footer className={css.bar}>
                <p role={problem ? "alert" : undefined} className={problem ? css.error : undefined}>
                    {problem ??
                        (busy
                            ? t.working
                            : !canPublish
                              ? t.waiting
                              : !publishable.length
                                ? t.allDropped
                                : edited.length
                                  ? t.changes(edited.length, edited.filter(Boolean).length)
                                  : "")}
                </p>
                {canPublish ? (
                    <>
                        <Button onClick={() => setDialog("return")} disabled={busy}>
                            {t.returnBack}
                        </Button>
                        <Button onClick={() => setDialog("schedule")} disabled={busy || !publishable.length}>
                            {t.schedule}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => run(() => approve())}
                            disabled={busy || !publishable.length}
                        >
                            {t.approve(publishable.length)}
                        </Button>
                    </>
                ) : (
                    mine && (
                        <Button
                            disabled={busy}
                            onClick={() =>
                                run(async () => {
                                    for (const { id } of batch) await review("withdraw", { id });
                                    onDone();
                                })
                            }
                        >
                            {t.withdraw}
                        </Button>
                    )
                )}
            </footer>
            {dialog === "return" && (
                <Dialog
                    title={t.returnBack}
                    hint={t.reasonHint}
                    confirm={t.confirmReturn}
                    ready={reason.trim() !== ""}
                    onConfirm={() => review("return", { ids: batch.map(item => item.id), reason }).then(onDone)}
                    onClose={() => setDialog(undefined)}
                >
                    <label className={css.field}>
                        {t.reason}
                        <textarea
                            rows={4}
                            maxLength={500}
                            value={reason}
                            onChange={event => setReason(event.target.value)}
                        />
                    </label>
                </Dialog>
            )}
            {dialog === "schedule" && (
                <Dialog
                    title={t.schedule}
                    hint={t.timeHint}
                    confirm={t.confirmSchedule}
                    ready={time !== ""}
                    onConfirm={async () => {
                        if (new Date(time).getTime() <= Date.now()) throw new Error(t.past);
                        await approve(new Date(time).toISOString());
                    }}
                    onClose={() => setDialog(undefined)}
                >
                    <label className={css.field}>
                        {t.time}
                        <input type="datetime-local" value={time} onChange={event => setTime(event.target.value)} />
                    </label>
                </Dialog>
            )}
        </>
    );
}

function Done({ batch }: { batch: Batch }) {
    return batch.map(submission => {
        const { id, title, status, decision, collection, entryId } = submission;
        return (
            <article key={id} className={css.entry}>
                <header>
                    <h3>{title}</h3>
                    <span className={css.badge}>{languageOf(submission)}</span>
                    <span className={css.badge} data-status={status}>
                        {t.status[status]}
                    </span>
                    <nav>
                        <a
                            className={`${css.button} ${css.secondary}`}
                            href={`/_emdash/admin/content/${collection}/${entryId}`}
                        >
                            {t.edit}
                        </a>
                    </nav>
                </header>
                {decision && (
                    <p className={css.meta}>
                        {[
                            decision.by && t.decidedBy(decision.by.name),
                            ago(decision.at),
                            decision.scheduledAt && t.scheduled(formatTime(decision.scheduledAt))
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                )}
                {decision?.reason && <Notice>{decision.reason}</Notice>}
            </article>
        );
    });
}

const batchInUrl = () => new URLSearchParams(window.location.search).get("batch");

export default function Review() {
    const { data, error, reload } = useLoad("review", async () => {
        const [me, { submissions }] = await Promise.all([
            call<{ id: string; role: number }>("GET", "auth/me"),
            review<{ submissions: StoredSubmission[] }>("list", {})
        ]);
        return { me, batches: batchesOf(submissions) };
    });
    const [tab, setTab] = useState<"pending" | "done">();
    const [chosen, setChosen] = useState(batchInUrl);
    const batches = useMemo(() => {
        const isPending = (batch: Batch) => batch.some(item => item.status === "pending");
        const all = data?.batches ?? [];
        return {
            pending: all.filter(isPending).map(batch => batch.filter(item => item.status === "pending") as Batch),
            done: all.filter(batch => !isPending(batch))
        };
    }, [data]);
    if (error !== null) return <Failed error={error} retry={reload} />;
    if (!data) return <Loading />;

    const linked = batches.done.some(batch => batch[0].batch === chosen) ? "done" : "pending";
    const shown = tab ?? linked;
    const list = batches[shown];
    const current = list.find(batch => batch[0].batch === chosen);
    const choose = (batch: string | null) => {
        setChosen(batch);
        setTab(shown);
        const url = new URL(window.location.href);
        if (batch) url.searchParams.set("batch", batch);
        else url.searchParams.delete("batch");
        window.history.replaceState(window.history.state, "", url);
    };
    return (
        <div className={css.page}>
            <PageHeader title={t.review} hint={t.reviewHint} />
            <div className={css.columns} data-open={current !== undefined}>
                <div className={css.list}>
                    <div className={css.tabs} role="tablist">
                        {(["pending", "done"] as const).map(name => (
                            <button
                                key={name}
                                type="button"
                                role="tab"
                                aria-selected={shown === name}
                                onClick={() => setTab(name)}
                            >
                                {t[name]}
                                {name === "pending" && batches.pending.length > 0 && <b>{batches.pending.length}</b>}
                            </button>
                        ))}
                    </div>
                    {!list.length && (
                        <p className={css.blank}>{shown === "pending" ? t.nothingPending : t.nothingDone}</p>
                    )}
                    {list.map(batch => (
                        <button
                            key={batch[0].batch}
                            type="button"
                            className={css.item}
                            aria-current={batch === current}
                            onClick={() => choose(batch[0].batch)}
                        >
                            <strong>{batch[0].note}</strong>
                            <span>{authorOf(batch[0])}</span>
                            <span>
                                {batch.length > 1 ? t.entries(batch.length) : batch[0].title} ·{" "}
                                {ago(batch[0].createdAt)}
                            </span>
                        </button>
                    ))}
                </div>
                <div className={css.detail}>
                    {current ? (
                        <>
                            <div className={css.backLink}>
                                <Button variant="ghost" onClick={() => choose(null)}>
                                    {t.back}
                                </Button>
                            </div>
                            <header className={css.summary}>
                                <h2>{current[0].note}</h2>
                                <p className={css.meta}>
                                    {authorOf(current[0])} · {formatTime(current[0].createdAt)}
                                </p>
                            </header>
                            {shown === "pending" ? (
                                <Pending
                                    key={current[0].batch}
                                    batch={current}
                                    canPublish={data.me.role >= editor}
                                    me={data.me.id}
                                    onDone={() => {
                                        choose(null);
                                        void reload();
                                    }}
                                />
                            ) : (
                                <Done batch={current} />
                            )}
                        </>
                    ) : (
                        list.length > 0 && <p className={css.blank}>{t.choose}</p>
                    )}
                </div>
            </div>
        </div>
    );
}
