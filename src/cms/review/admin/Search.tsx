import { useState } from "react";
import { localeInfo, type Locale } from "../../../i18n/locales";
import type { CheckedEntry } from "../../discover/audit";
import type { Issue } from "../../discover/checks";
import { crawlers, uses, type Agent } from "../../discover/crawlers";
import { messageOf, review, useLoad } from "./api";
import css from "./admin.module.css";
import Push from "./Push";
import { t } from "./strings";
import { Dialog, Failed, Loading, PageHeader } from "./ui";

interface Data {
    canEdit: boolean;
    indexable: boolean;
    blocked: Agent[];
    groups: CheckedEntry[][];
    clean: number;
}

const nameOf = (locale: string) => localeInfo[locale as Locale].name;

function describe(issue: Issue): string {
    switch (issue.kind) {
        case "title-long":
        case "description-long":
            return t.issues[issue.kind](issue.limit);
        case "alt":
            return t.issues.alt(issue.count);
        case "unfilled":
            return t.issues.unfilled(issue.items);
        case "links-broken":
            return t.issues["links-broken"](issue.links);
        case "links-moved":
            return t.issues["links-moved"](issue.links);
        case "title-duplicate":
        case "description-duplicate":
            return t.issues[issue.kind](issue.titles);
        case "untranslated":
            return t.issues.untranslated(issue.locales.map(nameOf));
        default:
            return t.issues[issue.kind]();
    }
}

// 同一处问题常常四种语言都有，合成一条，右边列出是哪几种语言，点了去改那一种
function Group({ entries }: { entries: CheckedEntry[] }) {
    const [first] = entries;
    const kinds = [...new Set(entries.flatMap(({ issues }) => issues.map(({ kind }) => kind)))];
    return (
        <li>
            <h3>
                <a href={first.path} target="_blank" rel="noreferrer">
                    {first.title}
                </a>
                <span className={css.meta}>{first.path}</span>
            </h3>
            {kinds.map(kind => {
                const affected = entries.filter(({ issues }) => issues.some(issue => issue.kind === kind));
                return (
                    <div key={kind} className={css.issue}>
                        <span>{describe(affected[0].issues.find(issue => issue.kind === kind)!)}</span>
                        <span className={css.languages}>
                            {affected.map(({ id, collection, title, locale }) => (
                                <a
                                    key={id}
                                    href={`/_emdash/admin/content/${collection}/${id}`}
                                    aria-label={t.editIn(title, nameOf(locale))}
                                    title={t.editIn(title, nameOf(locale))}
                                >
                                    {localeInfo[locale as Locale].short}
                                </a>
                            ))}
                        </span>
                    </div>
                );
            })}
        </li>
    );
}

function Checks({ groups, clean }: Pick<Data, "groups" | "clean">) {
    return (
        <section className={css.panel}>
            <h2>{t.checks}</h2>
            <p className={css.meta}>{t.checksHint}</p>
            {groups.length > 0 && (
                <ul className={css.checks}>
                    {groups.map(entries => (
                        <Group key={entries[0].id} entries={entries} />
                    ))}
                </ul>
            )}
            {clean > 0 && <p className={css.meta}>{groups.length ? t.checksRest(clean) : t.checksDone(clean)}</p>}
        </section>
    );
}

function Crawlers({ data }: { data: Data }) {
    const [blocked, setBlocked] = useState(data.blocked);
    const [asking, setAsking] = useState<Agent>();
    const [problem, setProblem] = useState<string>();
    const save = async (next: Agent[]) => {
        setProblem(undefined);
        setBlocked((await review<{ blocked: Agent[] }>("crawlers", { blocked: next })).blocked);
    };
    return (
        <section className={css.panel}>
            <h2>{t.crawlers}</h2>
            <p className={css.meta}>{data.indexable ? t.crawlersHint : t.notIndexable}</p>
            {problem && (
                <p role="alert" className={css.error}>
                    {problem}
                </p>
            )}
            {uses.map(use => (
                <div key={use} className={css.crawlers}>
                    <h3>{t.uses[use][0]}</h3>
                    <p className={css.meta}>{t.uses[use][1]}</p>
                    {crawlers
                        .filter(crawler => crawler.use === use)
                        .map(({ agent, vendor }) => (
                            <label key={agent}>
                                <span>
                                    <code>{agent}</code>
                                    <span className={css.meta}>{vendor}</span>
                                </span>
                                <input
                                    type="checkbox"
                                    role="switch"
                                    className={css.switch}
                                    checked={!blocked.includes(agent)}
                                    disabled={!data.canEdit}
                                    onChange={event => {
                                        const allowed = event.target.checked;
                                        // 关掉用来引用的，官网会从那家的 AI 搜索里消失，先确认
                                        if (!allowed && use === "cite") setAsking(agent);
                                        else
                                            save(
                                                allowed ? blocked.filter(item => item !== agent) : [...blocked, agent]
                                            ).catch((reason: unknown) => setProblem(messageOf(reason)));
                                    }}
                                />
                            </label>
                        ))}
                </div>
            ))}
            <p className={css.meta}>{t.crawlersNote}</p>
            {asking && (
                <Dialog
                    title={t.block(asking)}
                    hint={t.blockHint}
                    confirm={t.blockConfirm}
                    onConfirm={() => save([...blocked, asking])}
                    onClose={() => setAsking(undefined)}
                />
            )}
        </section>
    );
}

export default function Search() {
    const { data, error, reload } = useLoad("search", () => review<Data>("search"));
    return (
        <div className={css.page}>
            <PageHeader title={t.search} hint={t.searchHint} />
            <div className={css.agents}>
                {error !== null ? (
                    <Failed error={error} retry={reload} />
                ) : !data ? (
                    <Loading />
                ) : (
                    <>
                        <Checks groups={data.groups} clean={data.clean} />
                        <Crawlers data={data} />
                    </>
                )}
                <Push />
                <section className={css.panel}>
                    <h2>{t.files}</h2>
                    <p className={css.meta}>{t.filesHint}</p>
                    <ul className={css.files}>
                        {Object.entries(t.fileList).map(([file, text]) => (
                            <li key={file}>
                                <a href={`/${file}`} target="_blank" rel="noreferrer">
                                    {file}
                                </a>
                                <span className={css.meta}>{text}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}
