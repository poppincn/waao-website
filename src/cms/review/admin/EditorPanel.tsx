// 编辑页右侧「审核」一栏：没有发布权限的同事在这里交稿，提交之后走到哪一步也在这里看
import { useState } from "react";
import type { StoredSubmission } from "../submissions";
import { messageOf, review, submissionPage, useLoad } from "./api";
import css from "./admin.module.css";
import { languageName } from "./batches";
import { ago, t } from "./strings";
import { Button, Failed, Loading, Notice } from "./ui";

interface State {
    me: string;
    canPublish: boolean;
    last: StoredSubmission | null;
    drafts: { id: string; locale: string; changed: boolean; waiting: boolean }[];
}

interface Props {
    collection: string;
    // 后台每次自动保存后都会换成新的
    entry: { id: string; updatedAt: string; draftRevisionId: string | null };
}

export default function EditorPanel({ collection, entry }: Props) {
    const { data, error, reload } = useLoad(`${entry.id}:${entry.updatedAt}:${entry.draftRevisionId}`, () =>
        review<State>("entry", { collection, id: entry.id })
    );
    // 自动保存会重新取状态，取到之前先留着上一份，正在写的说明才不会被清掉
    const [shown, setShown] = useState<State>();
    if (data && data !== shown) setShown(data);
    const [note, setNote] = useState("");
    const [together, setTogether] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string>();
    if (error !== null) return <Failed error={error} retry={reload} />;
    if (!shown) return <Loading />;

    const { last, drafts, me, canPublish } = shown;
    const waiting = last?.status === "pending" ? last : null;
    const changed = drafts.find(({ id }) => id === entry.id)?.changed;
    const others = drafts.filter(item => item.id !== entry.id && item.changed);
    const run = (task: () => Promise<unknown>) => {
        setBusy(true);
        setProblem(undefined);
        task()
            .then(() => {
                setNote("");
                return reload();
            })
            .catch((reason: unknown) => setProblem(messageOf(reason)))
            .finally(() => setBusy(false));
    };
    const send = (text: string, ids: string[]) =>
        run(() => review("submit", { items: ids.map(id => ({ collection, id })), note: text }));
    const message = problem && (
        <p role="alert" className={css.error}>
            {problem}
        </p>
    );

    if (waiting)
        return (
            <div className={css.side}>
                <p>{t.waitingSince(waiting.by.name, ago(waiting.createdAt))}</p>
                <blockquote>{waiting.note}</blockquote>
                {waiting.revision !== entry.draftRevisionId && <p className={css.meta}>{t.waitingChanged}</p>}
                {message}
                <div className={css.sideActions}>
                    {canPublish && (
                        <a className={`${css.button} ${css.primary}`} href={submissionPage(waiting.batch)}>
                            {t.openReview}
                        </a>
                    )}
                    {(canPublish || waiting.by.id === me) && (
                        <Button disabled={busy} onClick={() => run(() => review("withdraw", { id: waiting.id }))}>
                            {t.withdraw}
                        </Button>
                    )}
                </div>
            </div>
        );
    if (!changed) return <p className={css.meta}>{t.submitNothing}</p>;
    return (
        <form
            className={css.side}
            onSubmit={event => {
                event.preventDefault();
                send(note, [entry.id, ...together.filter(id => others.some(item => item.id === id))]);
            }}
        >
            {last?.status === "returned" && last.decision?.reason && (
                <Notice>
                    {t.returnedBy(last.decision.by?.name ?? "")}
                    {last.decision.reason}
                </Notice>
            )}
            <label className={css.field}>
                {t.submitNote}
                <textarea
                    rows={3}
                    maxLength={500}
                    required
                    value={note}
                    placeholder={t.submitPlaceholder}
                    onChange={event => setNote(event.target.value)}
                />
            </label>
            {others.length > 0 && (
                <fieldset className={css.together}>
                    <legend>{t.submitWith}</legend>
                    {others.map(({ id, locale }) => (
                        <label key={id}>
                            <input
                                type="checkbox"
                                checked={together.includes(id)}
                                onChange={event =>
                                    setTogether(
                                        event.target.checked ? [...together, id] : together.filter(item => item !== id)
                                    )
                                }
                            />
                            {languageName(locale)}
                        </label>
                    ))}
                </fieldset>
            )}
            {message}
            <Button type="submit" variant={canPublish ? "secondary" : "primary"} disabled={busy || !note.trim()}>
                {t.submit}
            </Button>
            {canPublish && <p className={css.meta}>{t.submitOwn}</p>}
        </form>
    );
}
