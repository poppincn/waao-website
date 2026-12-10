import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useState } from "react";
import { contact } from "../content/brand";
import { useI18n } from "../i18n";
import { localeInfo, localePath, locales } from "../i18n/locales";
import type { Tone } from "../lib/tone-context";
import styles from "./Topbar.module.css";
import Wordmark from "./Wordmark";

const sections = [
    ["works", "#works"],
    ["platform", "#platform"],
    ["world", "#world"],
    ["team", "#team"]
] as const;

function LocaleLinks({ className }: { className: string }) {
    const { locale } = useI18n();
    return (
        <ul className={className}>
            {locales.map(item => (
                <li key={item}>
                    <a
                        href={localePath(item)}
                        hrefLang={localeInfo[item].htmlLang}
                        lang={localeInfo[item].htmlLang}
                        aria-current={item === locale ? "true" : undefined}
                        title={localeInfo[item].name}
                    >
                        {localeInfo[item].short}
                    </a>
                </li>
            ))}
        </ul>
    );
}

// 顶栏：往下滚时收起，往上滚时出现；离开首屏后加一层随明暗变化的毛玻璃底
// consult：手机版在顶栏常驻「咨询」，直接打开企业微信客服
export default function Topbar({ tone, consult = false }: { tone: Tone; consult?: boolean }) {
    const { t, locale } = useI18n();
    const { scrollY } = useScroll();
    const [hidden, setHidden] = useState(false);
    const [solid, setSolid] = useState(false);
    const [menu, setMenu] = useState(false);

    useMotionValueEvent(scrollY, "change", current => {
        const previous = scrollY.getPrevious() ?? 0;
        setSolid(current > 80);
        setHidden(current > previous && current > 240);
    });

    useEffect(() => {
        if (!menu) return;
        const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenu(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [menu]);

    return (
        <>
            <motion.header
                className={styles.bar}
                data-tone={menu ? "dark" : tone}
                data-solid={solid && !menu}
                animate={{ y: hidden && !menu ? "-110%" : "0%" }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
                <a href={localePath(locale)} className={styles.brand} aria-label={t.a11y.home}>
                    <Wordmark title={t.meta.siteName} />
                </a>
                <nav className={styles.nav} aria-label={t.meta.siteName}>
                    {sections.map(([key, href]) => (
                        <a key={key} href={href}>
                            {t.nav[key]}
                        </a>
                    ))}
                </nav>
                <div className={styles.actions}>
                    <LocaleLinks className={styles.locales} />
                    <a href="#contact" className={`pill ${styles.cta}`}>
                        {t.nav.contact}
                    </a>
                    {consult && (
                        <a
                            href={contact.wecom}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`pill ${styles.consult}`}
                        >
                            {t.mobile.consult}
                        </a>
                    )}
                    <button
                        type="button"
                        className={styles.menuButton}
                        aria-expanded={menu}
                        aria-controls="site-menu"
                        aria-label={menu ? t.a11y.closeMenu : t.a11y.menu}
                        onClick={() => setMenu(open => !open)}
                    >
                        <span className={styles.burger} data-open={menu} aria-hidden="true">
                            <span />
                            <span />
                        </span>
                    </button>
                </div>
            </motion.header>
            <AnimatePresence>
                {menu && (
                    <motion.div
                        id="site-menu"
                        className={styles.menu}
                        initial={{ clipPath: "inset(0 0 100% 0)" }}
                        animate={{ clipPath: "inset(0 0 0% 0)" }}
                        exit={{ clipPath: "inset(0 0 100% 0)" }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <nav aria-label={t.meta.siteName}>
                            {[...sections, ["contact", "#contact"] as const].map(([key, href], index) => (
                                <motion.a
                                    key={key}
                                    href={href}
                                    onClick={() => setMenu(false)}
                                    initial={{ opacity: 0, y: 40 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.15 + index * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                                >
                                    <small>{String(index + 1).padStart(2, "0")}</small>
                                    {t.nav[key]}
                                </motion.a>
                            ))}
                        </nav>
                        <LocaleLinks className={styles.menuLocales} />
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
