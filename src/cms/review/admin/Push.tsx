import { useState } from "react";
import type { Delivery } from "../../outbound/outbox";
import type { Engine } from "../../outbound/search-engines";
import { messageOf, review, useLoad } from "./api";
import css from "./admin.module.css";
import Connection from "./Connection";
import { ago, t } from "./strings";
import { Button, Failed, Loading } from "./ui";

interface State {
    engine: Engine;
    ready: boolean;
    last: Delivery | null;
    waiting: number;
}

interface Data {
    production: boolean;
    canPublish: boolean;
    isAdmin: boolean;
    engines: State[];
}

function Result({ ready, last, waiting }: State) {
    if (!ready) return <p>{t.push.unset}</p>;
    return (
        <>
            {last?.refusal && (
                <p className={css.error}>
                    {t.connection.failed(ago(last.at), t.reasons[last.refusal.reason](last.refusal.detail))}
                </p>
            )}
            {last && !last.refusal && <p>{t.push.last(ago(last.at), last.count)}</p>}
            {waiting > 0 && <p>{last?.left ? t.push.tomorrow(waiting) : t.push.waiting(waiting)}</p>}
            {!last && !waiting && <p>{t.push.nothing}</p>}
        </>
    );
}

export default function Push() {
    const { data, error, reload } = useLoad("push", () => review<Data>("push"));
    const [setting, setSetting] = useState(false);
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string>();
    const waiting = data?.engines.some(state => state.ready && state.waiting > 0);
    return (
        <section className={css.panel}>
            <h2>{t.push.title}</h2>
            <p className={css.meta}>{t.push.hint}</p>
            {error !== null ? (
                <Failed error={error} retry={reload} />
            ) : !data ? (
                <Loading />
            ) : !data.production ? (
                <p className={css.meta}>{t.push.off}</p>
            ) : (
                <>
                    <ul className={css.engines}>
                        {data.engines.map(state => (
                            <li key={state.engine}>
                                <div>
                                    <h3>{t.push.engines[state.engine][0]}</h3>
                                    <p className={css.meta}>{t.push.engines[state.engine][1]}</p>
                                    <Result {...state} />
                                </div>
                                {state.engine === "baidu" && data.isAdmin && (
                                    <Button onClick={() => setSetting(true)}>{t.push.set}</Button>
                                )}
                            </li>
                        ))}
                    </ul>
                    {problem && (
                        <p role="alert" className={css.error}>
                            {problem}
                        </p>
                    )}
                    {data.canPublish && waiting && (
                        <div className={css.sideActions}>
                            <Button
                                disabled={busy}
                                onClick={() => {
                                    setBusy(true);
                                    setProblem(undefined);
                                    review("push/now", {})
                                        .then(reload)
                                        .catch((reason: unknown) => setProblem(messageOf(reason)))
                                        .finally(() => setBusy(false));
                                }}
                            >
                                {busy ? t.working : t.push.now}
                            </Button>
                        </div>
                    )}
                </>
            )}
            {setting && (
                <Connection
                    text={t.baidu}
                    example="http://data.zz.baidu.com/urls?site=…&token=…"
                    ready={data?.engines.find(({ engine }) => engine === "baidu")?.ready ?? false}
                    save={address => review("push/baidu", { address }).then(reload)}
                    onClose={() => setSetting(false)}
                />
            )}
        </section>
    );
}
