// 仪表盘上的「审核」：能发布的同事看到等着处理的，其余的人看到自己交的稿子走到哪一步
import { loadSubmissions, submissionPage, useLoad } from "./api";
import css from "./admin.module.css";
import { authorOf, batchesOf, type Batch } from "./batches";
import { ago, t } from "./strings";
import { Failed, Loading } from "./ui";

const most = 5;

function List({ title, batches }: { title: string; batches: Batch[] }) {
    if (!batches.length) return null;
    return (
        <section>
            <h3>{title}</h3>
            <ul>
                {batches.slice(0, most).map(([first]) => (
                    <li key={first.batch}>
                        <a href={submissionPage(first.batch)}>
                            <strong>{first.note}</strong>
                            <span>
                                {authorOf(first)} · {ago(first.createdAt)}
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function Waiting() {
    const { data, error, reload } = useLoad("waiting", loadSubmissions);
    if (error !== null) return <Failed error={error} retry={reload} />;
    if (!data) return <Loading />;

    const { submissions, me, canPublish } = data;
    // 同一篇只看最近一次：退回之后重新交过的，不再算退回
    const latest = new Set(new Map(submissions.toReversed().map(item => [item.entryId, item.id])).values());
    const mine = submissions.filter(item => item.by.id === me && latest.has(item.id));
    const pending = batchesOf(submissions.filter(item => item.status === "pending"));
    const ownPending = pending.filter(([first]) => first.by.id === me);
    const returned = batchesOf(mine.filter(item => item.status === "returned"));
    const shown = canPublish ? pending : ownPending;
    return (
        <div className={css.waiting}>
            <List title={canPublish ? t.widgetWaiting(shown.length) : t.widgetMine} batches={shown} />
            <List title={t.widgetReturned} batches={returned} />
            {!shown.length && !returned.length && <p className={css.meta}>{t.widgetNothing}</p>}
            {shown.length + returned.length > 0 && (
                <a className={css.link} href="/_emdash/admin/plugins/review/submissions">
                    {t.widgetAll}
                </a>
            )}
        </div>
    );
}
