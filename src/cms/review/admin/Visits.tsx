import { useState, type KeyboardEvent, type ReactNode } from "react";
import { localeInfo } from "../../../i18n/locales";
import { describeSource, robotKind } from "../../visits/sources";
import type { ranges, Visits as Data } from "../../visits/visits";
import { review, useLoad } from "./api";
import css from "./admin.module.css";
import { chinese, formatDay, formatNumber, t } from "./strings";
import { Failed, Loading, PageHeader } from "./ui";

type Range = (typeof ranges)[number];
const choices: Range[] = [7, 30, 90];
// 横轴每隔几天写一个日期
const every: Record<Range, number> = { 7: 1, 30: 7, 90: 15 };

/** 纵轴的最大值，取 2、4、10、20、40、100……，一半也是整数 */
function ceiling(value: number): number {
    for (let unit = 1; ; unit *= 10) for (const step of [2, 4, 10]) if (step * unit >= value) return step * unit;
}

function Tile({ label, value, before, range }: { label: string; value: number; before?: number; range: Range }) {
    return (
        <div className={css.panel}>
            <span className={css.meta}>{label}</span>
            <strong className={css.figure}>{formatNumber(value)}</strong>
            {before !== undefined && <span className={css.meta}>{t.compared(range, before, value)}</span>}
        </div>
    );
}

function Chart({ days, range }: { days: Data["days"]; range: Range }) {
    const [active, setActive] = useState<number>();
    const max = ceiling(Math.max(...days.map(({ views }) => views)));
    const current = active === undefined ? undefined : days[active];
    const move = (event: KeyboardEvent) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        setActive(Math.min(days.length - 1, Math.max(0, (active ?? days.length) + step)));
    };
    return (
        <section className={css.panel}>
            <h2>{t.daily}</h2>
            <div className={css.chart}>
                <div className={css.scale} aria-hidden="true">
                    {[max, max / 2, 0].map(value => (
                        <span key={value}>{formatNumber(value)}</span>
                    ))}
                </div>
                <div
                    className={css.bars}
                    role="img"
                    tabIndex={0}
                    aria-label={t.dailyLabel(range)}
                    style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
                    onKeyDown={move}
                    onFocus={() => setActive(active ?? days.length - 1)}
                    onBlur={() => setActive(undefined)}
                    onPointerLeave={() => setActive(undefined)}
                >
                    {current && (
                        // 靠边的往里收，不超出图表
                        <div
                            className={css.tip}
                            style={{
                                left: `${((active! + 0.5) / days.length) * 100}%`,
                                transform: `translateX(-${(active! / (days.length - 1)) * 100}%)`
                            }}
                        >
                            <span>{formatDay(current.day)}</span>
                            <b>{t.viewsOf(current.views)}</b>
                            <span>{t.visitsOf(current.visits)}</span>
                        </div>
                    )}
                    {days.map(({ day, views }, index) => (
                        <div
                            key={day}
                            className={css.slot}
                            data-active={index === active || undefined}
                            onPointerMove={() => setActive(index)}
                        >
                            <i style={{ height: `${(views / max) * 100}%` }} />
                            {(days.length - 1 - index) % every[range] === 0 && <span>{formatDay(day)}</span>}
                        </div>
                    ))}
                </div>
            </div>
            <p className={css.spoken} aria-live="polite">
                {current && `${formatDay(current.day)} ${t.viewsOf(current.views)} ${t.visitsOf(current.visits)}`}
            </p>
            <details className={css.details}>
                <summary>{t.asTable}</summary>
                <table>
                    <thead>
                        <tr>
                            <th scope="col">{t.day}</th>
                            <th scope="col">{t.totals.views}</th>
                            <th scope="col">{t.totals.visits}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {days.toReversed().map(({ day, views, visits }) => (
                            <tr key={day}>
                                <th scope="row">{formatDay(day)}</th>
                                <td>{formatNumber(views)}</td>
                                <td>{formatNumber(visits)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </details>
        </section>
    );
}

interface Ranked {
    key: string;
    name: ReactNode;
    note: string;
    count: number;
}

function Ranking({ title, hint, empty, rows }: { title: string; hint: string; empty: string; rows: Ranked[] }) {
    const most = Math.max(...rows.map(({ count }) => count));
    return (
        <section className={css.panel}>
            <h2>{title}</h2>
            <p className={css.meta}>{hint}</p>
            {rows.length ? (
                <ol className={css.ranking}>
                    {rows.map(({ key, name, note, count }) => (
                        <li key={key}>
                            <span>{name}</span>
                            <b>{formatNumber(count)}</b>
                            <span className={css.meta}>{note}</span>
                            <i style={{ width: `${(count / most) * 100}%` }} />
                        </li>
                    ))}
                </ol>
            ) : (
                <p className={css.blank}>{empty}</p>
            )}
        </section>
    );
}

export default function Visits() {
    const [range, setRange] = useState<Range>(30);
    const { data, error, reload } = useLoad(String(range), () => review<Data>("visits", { days: range }));
    return (
        <div className={css.page}>
            <PageHeader title={t.visits} hint={t.visitsHint}>
                <div className={`${css.tabs} ${css.ranges}`} role="group" aria-label={t.range}>
                    {choices.map(days => (
                        <button key={days} type="button" aria-pressed={days === range} onClick={() => setRange(days)}>
                            {t.lastDays(days)}
                        </button>
                    ))}
                </div>
            </PageHeader>
            {error !== null ? (
                <Failed error={error} retry={reload} />
            ) : !data ? (
                <Loading />
            ) : (
                <div className={css.visits}>
                    <div className={css.tiles}>
                        {(["views", "visits", "fromAi", "robots"] as const).map(name => (
                            <Tile
                                key={name}
                                label={t.totals[name]}
                                value={data.totals[name]}
                                before={data.before?.[name]}
                                range={range}
                            />
                        ))}
                    </div>
                    <Chart days={data.days} range={range} />
                    <div className={css.rankings}>
                        <Ranking
                            title={t.topPages}
                            hint={t.topPagesHint}
                            empty={t.noVisits}
                            rows={data.pages.map(({ path, title, locale, views }) => ({
                                key: path,
                                name: (
                                    <a href={path} target="_blank" rel="noreferrer">
                                        {title || t.articleList}
                                    </a>
                                ),
                                note: `${localeInfo[locale].name} · ${path}`,
                                count: views
                            }))}
                        />
                        <Ranking
                            title={t.sources}
                            hint={t.sourcesHint}
                            empty={t.noVisits}
                            rows={data.sources.map(({ source, visits }) => {
                                const { name, kind } = describeSource(source, chinese);
                                return {
                                    key: source,
                                    name: name || t.direct,
                                    note: t.sourceKinds[kind],
                                    count: visits
                                };
                            })}
                        />
                        <Ranking
                            title={t.robots}
                            hint={t.robotsHint}
                            empty={t.noRobots}
                            rows={data.robots.map(({ robot, pages, reads }) => ({
                                key: robot,
                                name: robot,
                                note: `${t.sourceKinds[robotKind(robot)]} · ${t.pagesRead(pages)}`,
                                count: reads
                            }))}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
