import { useState } from "react";
import type { Grant } from "../../agents/grants";
import { levels, type Level } from "../../agents/policy";
import { messageOf, review, useLoad } from "./api";
import css from "./admin.module.css";
import { ago, t } from "./strings";
import { Button, Dialog, Failed, Loading, PageHeader } from "./ui";

function Address() {
    const address = `${window.location.origin}/_emdash/api/mcp`;
    const [copied, setCopied] = useState(false);
    return (
        <section className={css.panel}>
            <h2>{t.address}</h2>
            <p className={css.meta}>{t.addressHint}</p>
            <div className={css.address}>
                <code>{address}</code>
                <Button
                    onClick={() =>
                        void navigator.clipboard.writeText(address).then(() => {
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                        })
                    }
                >
                    <span aria-live="polite">{copied ? t.copied : t.copy}</span>
                </Button>
            </div>
            <ol className={css.steps}>
                {t.steps.map(step => (
                    <li key={step}>{step}</li>
                ))}
            </ol>
        </section>
    );
}

export default function Agents() {
    const { data, error, reload } = useLoad("agents", () => review<{ isAdmin: boolean; agents: Grant[] }>("agents"));
    const [asking, setAsking] = useState<{ agent: Grant; about: "publish" | "disconnect" }>();
    const [problem, setProblem] = useState<string>();
    const nameOf = (agent: Grant) => agent.name || t.unnamed;
    const setLevel = async (agent: Grant, level: Level) => {
        await review("agents/level", { id: agent.id, level });
        await reload();
    };
    return (
        <div className={css.page}>
            <PageHeader title={t.agents} hint={t.agentsHint} />
            <div className={css.agents}>
                <section className={css.panel}>
                    <h2>{t.connected}</h2>
                    {problem && (
                        <p role="alert" className={css.error}>
                            {problem}
                        </p>
                    )}
                    {error !== null ? (
                        <Failed error={error} retry={reload} />
                    ) : !data ? (
                        <Loading />
                    ) : data.agents.length ? (
                        <ul className={css.agentList}>
                            {data.agents.map(agent => (
                                <li key={agent.id}>
                                    <div>
                                        <strong>{nameOf(agent)}</strong>
                                        <span className={css.meta}>
                                            {t.owner(agent.owner.name)} ·{" "}
                                            {agent.lastUsedAt ? t.lastUsed(ago(agent.lastUsedAt)) : t.neverUsed}
                                        </span>
                                    </div>
                                    <select
                                        aria-label={`${nameOf(agent)} · ${t.level}`}
                                        value={agent.level}
                                        onChange={event => {
                                            const level = event.target.value as Level;
                                            setProblem(undefined);
                                            if (level === "publish") setAsking({ agent, about: "publish" });
                                            else
                                                setLevel(agent, level).catch((reason: unknown) =>
                                                    setProblem(messageOf(reason))
                                                );
                                        }}
                                    >
                                        {levels.map(level => (
                                            <option
                                                key={level}
                                                value={level}
                                                disabled={level === "publish" && !data.isAdmin}
                                            >
                                                {t.levels[level][0]}
                                            </option>
                                        ))}
                                    </select>
                                    <Button onClick={() => setAsking({ agent, about: "disconnect" })}>
                                        {t.disconnect}
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className={css.meta}>{t.nobody}</p>
                    )}
                </section>
                <Address />
                <section className={css.panel}>
                    <h2>{t.levelsTitle}</h2>
                    <dl className={css.levels}>
                        {levels.map(level => (
                            <div key={level}>
                                <dt>{t.levels[level][0]}</dt>
                                <dd>{t.levels[level][1]}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className={css.meta}>{t.never}</p>
                </section>
            </div>
            {asking && (
                <Dialog
                    title={
                        asking.about === "publish"
                            ? t.allowPublish(nameOf(asking.agent))
                            : t.disconnectTitle(nameOf(asking.agent))
                    }
                    hint={asking.about === "publish" ? t.allowPublishHint : t.disconnectHint}
                    confirm={asking.about === "publish" ? t.allow : t.disconnect}
                    onConfirm={() =>
                        asking.about === "publish"
                            ? setLevel(asking.agent, "publish")
                            : review("agents/revoke", { id: asking.agent.id }).then(reload)
                    }
                    onClose={() => setAsking(undefined)}
                />
            )}
        </div>
    );
}
