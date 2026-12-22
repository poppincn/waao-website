import { useId, useState, type ReactNode } from "react";
import { messageOf } from "./api";
import css from "./admin.module.css";
import { t } from "./strings";
import { Button, Modal } from "./ui";

interface Props {
    text: (typeof t)["wecom"] | (typeof t)["baidu"];
    example: string;
    // 已经填过地址。地址保存后只在服务器上用，不再传回来
    ready: boolean;
    save: (address: string | null) => Promise<unknown>;
    test?: () => Promise<unknown>;
    onClose: () => void;
    children?: ReactNode;
}

/** 填写外部服务给的地址：怎么拿到、保存、更换、停用 */
export default function Connection({ text, example, ready, save, test, onClose, children }: Props) {
    const [address, setAddress] = useState("");
    const [busy, setBusy] = useState(false);
    const [outcome, setOutcome] = useState<{ done?: string; error?: string }>({});
    const field = useId();
    const run = (work: () => Promise<unknown>, done: string) => {
        setBusy(true);
        setOutcome({});
        work()
            .then(() => {
                setAddress("");
                setOutcome({ done });
            })
            .catch((reason: unknown) => setOutcome({ error: messageOf(reason) }))
            .finally(() => setBusy(false));
    };
    return (
        <Modal title={text.title} onClose={onClose}>
            <p>{text.hint}</p>
            <ol className={css.steps}>
                {text.steps.map(step => (
                    <li key={step}>{step}</li>
                ))}
            </ol>
            <form
                onSubmit={event => {
                    event.preventDefault();
                    run(() => save(address), text.saved);
                }}
            >
                <label className={css.field} htmlFor={field}>
                    {text.address}
                    <input
                        id={field}
                        value={address}
                        placeholder={ready ? t.connection.kept : example}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={event => setAddress(event.target.value)}
                    />
                </label>
                <p className={css.meta}>{text.note}</p>
                <div role="status">
                    {outcome.done && <p className={css.done}>{outcome.done}</p>}
                    {!outcome.done && !outcome.error && children}
                </div>
                {outcome.error && (
                    <p role="alert" className={css.error}>
                        {outcome.error}
                    </p>
                )}
                <div className={css.dialogActions}>
                    {ready && (
                        <Button
                            variant="ghost"
                            disabled={busy}
                            onClick={() => run(() => save(null), t.connection.stopped)}
                        >
                            {t.connection.stop}
                        </Button>
                    )}
                    {ready && test && (
                        <Button disabled={busy} onClick={() => run(test, t.wecom.tested)}>
                            {t.wecom.test}
                        </Button>
                    )}
                    <Button type="submit" variant="primary" disabled={busy || !address.trim()}>
                        {text.save}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
