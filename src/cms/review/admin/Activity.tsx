import { useState } from "react";
import type { Action, Activity as Entry } from "../../activity";
import type { Level } from "../../agents/policy";
import { editorPage, messageOf, review, useLoad } from "./api";
import css from "./admin.module.css";
import { languageName } from "./batches";
import { ago, dayOf, t, timeOf } from "./strings";
import { Button, Failed, Loading, PageHeader } from "./ui";

interface Page {
    items: Entry[];
    hasMore: boolean;
    people: { id: string; name: string }[];
}

const kinds = {
    publish: ["publish", "schedule", "unschedule", "unpublish", "seo"],
    review: ["submit", "withdraw", "return"],
    edit: ["create", "save", "trash", "restore", "delete"],
    media: ["media-add", "media-edit", "media-replace", "media-remove"],
    site: ["menu", "terms", "redirect", "crawlers", "settings"],
    people: [
        "member-invite",
        "member-edit",
        "member-review",
        "member-disable",
        "member-enable",
        "agent-connect",
        "agent-level",
        "agent-revoke"
    ]
} satisfies Record<string, Action[]>;
type Kind = keyof typeof kinds;

function detailOf({ action, detail }: Entry): string {
    if (action === "crawlers") return t.blockedNow(detail);
    if (action === "member-review") return detail === "on" ? t.reviewOn : t.reviewOff;
    if (action === "settings") return t.settingsChanged[detail] ?? detail;
    if (action === "agent-level") return t.levels[detail as Level]?.[0] ?? detail;
    return detail;
}

// 删掉的打不开了，不给链接
const gone: ReadonlySet<Action> = new Set(["trash", "delete"]);

/** titled 为 false 时放在某一篇的编辑页里：不用写是哪一篇，也没有按天分组，时间写成「3 小时前」 */
export function Row({ entry, titled = true }: { entry: Entry; titled?: boolean }) {
    const { who, agent, action, collection, entryId, locale, title } = entry;
    const detail = detailOf(entry);
    return (
        <li>
            <time dateTime={entry.at}>{titled ? timeOf(entry.at) : ago(entry.at)}</time>
            <div>
                <p>
                    <strong>{who ? who.name : t.automatic}</strong> {agent !== null && `${t.byAgent(agent)} `}
                    {t.did[action]}
                    {titled && title && (
                        <>
                            {" "}
                            {collection && entryId && !gone.has(action) ? (
                                <a href={editorPage(collection, entryId)}>{title}</a>
                            ) : (
                                <b>{title}</b>
                            )}
                        </>
                    )}
                    {titled && locale && <span className={css.badge}>{languageName(locale)}</span>}
                </p>
                {detail && <p className={css.meta}>{detail}</p>}
            </div>
        </li>
    );
}

export default function Activity() {
    const [who, setWho] = useState("");
    const [kind, setKind] = useState<Kind | "all">("all");
    const filter = { ...(who ? { userId: who } : {}), ...(kind === "all" ? {} : { actions: kinds[kind] }) };
    const { data, error, reload } = useLoad(`${who}:${kind}`, () => review<Page>("activity", filter));
    const [older, setOlder] = useState<{ after: Page; items: Entry[]; hasMore: boolean }>();
    const [problem, setProblem] = useState<string>();
    // 换了筛选条件，先前往下翻出来的就不算数了
    const more = older && older.after === data ? older : undefined;
    const items = [...(data?.items ?? []), ...(more?.items ?? [])];
    const people = data?.people ?? [];
    return (
        <div className={css.page}>
            <PageHeader title={t.activity} hint={t.activityHint}>
                <div className={css.filters}>
                    {(people.length > 1 || who) && (
                        <select aria-label={t.activityWho} value={who} onChange={event => setWho(event.target.value)}>
                            <option value="">{t.activityEveryone}</option>
                            {people.map(({ id, name }) => (
                                <option key={id} value={id}>
                                    {name}
                                </option>
                            ))}
                        </select>
                    )}
                    <select
                        aria-label={t.activityKind}
                        value={kind}
                        onChange={event => setKind(event.target.value as Kind | "all")}
                    >
                        {(["all", ...Object.keys(kinds)] as (Kind | "all")[]).map(name => (
                            <option key={name} value={name}>
                                {t.activityKinds[name]}
                            </option>
                        ))}
                    </select>
                </div>
            </PageHeader>
            {error !== null ? (
                <Failed error={error} retry={reload} />
            ) : !data ? (
                <Loading />
            ) : !items.length ? (
                <p className={css.blank}>{t.activityNothing}</p>
            ) : (
                <div className={css.days}>
                    {[...new Set(items.map(item => dayOf(item.at)))].map(day => (
                        <section key={day}>
                            <h2>{day}</h2>
                            <ol className={css.log}>
                                {items
                                    .filter(item => dayOf(item.at) === day)
                                    .map(item => (
                                        <Row key={item.id} entry={item} />
                                    ))}
                            </ol>
                        </section>
                    ))}
                    {problem && (
                        <p role="alert" className={css.error}>
                            {problem}
                        </p>
                    )}
                    {(more ?? data).hasMore && (
                        <Button
                            onClick={() => {
                                setProblem(undefined);
                                review<Page>("activity", { ...filter, before: items.at(-1)!.id })
                                    .then(page =>
                                        setOlder({
                                            after: data,
                                            items: [...(more?.items ?? []), ...page.items],
                                            hasMore: page.hasMore
                                        })
                                    )
                                    .catch((reason: unknown) => setProblem(messageOf(reason)));
                            }}
                        >
                            {t.activityMore}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
