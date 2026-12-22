import css from "./admin.module.css";
import { guide } from "./guide";
import { chinese, t } from "./strings";
import { PageHeader } from "./ui";

/** 给外宣同事的使用说明：每件事怎么做，并且能直接点到做这件事的地方 */
export default function Guide() {
    const chapters = chinese ? guide.zh : guide.en;
    return (
        <div className={css.page}>
            <PageHeader title={t.guide} hint={t.guideHint} />
            <div className={css.guide}>
                <nav aria-label={t.guide}>
                    <ul>
                        {chapters.map(({ id, title }) => (
                            <li key={id}>
                                <a href={`#${id}`}>{title}</a>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div>
                    {chapters.map(({ id, title, links, steps, notes }) => (
                        <section key={id} id={id} className={css.panel}>
                            <header>
                                <h2>{title}</h2>
                                {links.map(({ label, href }) => (
                                    <a key={href} href={href}>
                                        {t.goTo(label)}
                                    </a>
                                ))}
                            </header>
                            {steps.length > 1 ? (
                                <ol className={css.steps}>
                                    {steps.map(step => (
                                        <li key={step}>{step}</li>
                                    ))}
                                </ol>
                            ) : (
                                <p>{steps[0]}</p>
                            )}
                            {notes?.map(note => (
                                <p key={note} className={css.meta}>
                                    {note}
                                </p>
                            ))}
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
}
