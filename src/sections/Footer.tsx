import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import Wordmark from "../components/Wordmark";
import { brandName, icp } from "../content/brand";
import { format, useI18n } from "../i18n";
import { localeInfo, localePath, locales } from "../i18n/locales";
import styles from "./Footer.module.css";

export default function Footer() {
    const { t, locale } = useI18n();
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
    const rise = useTransform(scrollYProgress, [0, 1], ["40%", "0%"]);

    return (
        <footer ref={ref} className={styles.footer}>
            <div className={styles.row}>
                <p className={styles.tagline}>
                    {brandName} · {t.footer.tagline}
                </p>
                <ul className={styles.locales}>
                    {locales.map(item => (
                        <li key={item}>
                            <a
                                href={localePath(item)}
                                hrefLang={localeInfo[item].htmlLang}
                                lang={localeInfo[item].htmlLang}
                                aria-current={item === locale ? "true" : undefined}
                            >
                                {localeInfo[item].name}
                            </a>
                        </li>
                    ))}
                </ul>
                <a href="#top" className={styles.top}>
                    {t.footer.backToTop} ↑
                </a>
            </div>
            <motion.div className={styles.mark} style={{ y: rise }} aria-hidden="true">
                <Wordmark title="" />
            </motion.div>
            <div className={styles.legal}>
                <span>{format(t.footer.copyright, { year: new Date().getFullYear() })}</span>
                <a href={icp.href} target="_blank" rel="noopener noreferrer">
                    {icp.number}
                </a>
            </div>
        </footer>
    );
}
