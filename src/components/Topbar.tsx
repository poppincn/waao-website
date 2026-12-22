import { useLenis } from "lenis/react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { localeInfo, localePath, locales } from "../i18n/locales";
import { useSite } from "../lib/site-context";
import type { Tone } from "../lib/tone-context";
import styles from "./Topbar.module.css";
import Wordmark from "./Wordmark";

function LocaleLinks({ className }: { className: string }) {
    const { locale } = useI18n();
    const { paths } = useSite();
    return (
        <ul className={className}>
            {locales.map(item => (
                <li key={item}>
                    <a
                        href={paths[item]}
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
export default function Topbar({ tone }: { tone: Tone }) {
    const { t, locale } = useI18n();
    const { nav, contact, wecom } = useSite();
    const { scrollY } = useScroll();
    const [hidden, setHidden] = useState(false);
    const [solid, setSolid] = useState(false);
    const [menu, setMenu] = useState(false);

    useMotionValueEvent(scrollY, "change", current => {
        const previous = scrollY.getPrevious() ?? 0;
        setSolid(current > 80);
        setHidden(current > previous && current > 240);
    });

    // 菜单盖满整屏：打开时背后的页面不能滚动，键盘和读屏也到不了；按 Esc 关掉后，焦点回到菜单按钮
    const button = useRef<HTMLButtonElement>(null);
    const lenis = useLenis();
    useEffect(() => {
        if (!menu) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setMenu(false);
            button.current?.focus();
        };
        const behind = document.querySelectorAll<HTMLElement>("#main, .site > footer");
        const lock = (locked: boolean) => {
            for (const element of behind) element.inert = locked;
            document.documentElement.style.overflow = locked ? "hidden" : "";
            if (locked) lenis?.stop();
            else lenis?.start();
        };
        lock(true);
        window.addEventListener("keydown", onKey);
        // 平板转成横屏后顶栏里就是导航，菜单按钮不见了，菜单也收起来
        const wide = matchMedia("(width >= 960px)");
        const onWide = () => setMenu(false);
        wide.addEventListener("change", onWide);
        return () => {
            lock(false);
            window.removeEventListener("keydown", onKey);
            wide.removeEventListener("change", onWide);
        };
    }, [menu, lenis]);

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
                <nav className={styles.nav} aria-label={t.a11y.nav}>
                    {nav.map(({ label, href }, index) => (
                        <a key={index} href={href}>
                            {label}
                        </a>
                    ))}
                </nav>
                <div className={styles.actions}>
                    <LocaleLinks className={styles.locales} />
                    <a href={contact} className={`pill ${styles.cta}`}>
                        {t.nav.contact}
                    </a>
                    {/* 手机上顶栏常驻「咨询」，直接打开企业微信客服（屏幕窄时代替「联系我们」） */}
                    <a
                        href={wecom || contact}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`pill ${styles.consult}`}
                    >
                        {t.mobile.consult}
                    </a>
                    <button
                        ref={button}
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
                        <nav aria-label={t.a11y.nav}>
                            {[...nav, { label: t.nav.contact, href: contact }].map(({ label, href }, index) => (
                                <motion.a
                                    key={index}
                                    href={href}
                                    onClick={() => setMenu(false)}
                                    initial={{ opacity: 0, y: 40 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.15 + index * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                                >
                                    <small>{String(index + 1).padStart(2, "0")}</small>
                                    {label}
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
