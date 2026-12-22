import { messages } from "../i18n";
import { localePath, type Locale } from "../i18n/locales";
import type { Site } from "../lib/site-context";
import styles from "./NotFound.module.css";
import Shell from "./Shell";
import { RevealText } from "./Text";

/** 地址打不开时的提示页：说清楚情况，给出能去的地方 */
export default function NotFound({ locale, site }: { locale: Locale; site: Site }) {
    const t = messages[locale];
    return (
        <Shell locale={locale} site={site} tone="light">
            <section className={styles.missing}>
                <p className="kicker">404</p>
                <RevealText as="h1" className={`display ${styles.title}`} text={t.missing.title} />
                <p className="lead">{t.missing.text}</p>
                <p className={styles.links}>
                    <a className="pill" href={localePath(locale)}>
                        {t.missing.home}
                    </a>
                    {site.nav.map(({ label, href }) => (
                        <a key={href} href={href}>
                            {label}
                        </a>
                    ))}
                </p>
            </section>
        </Shell>
    );
}
