import { useLenis } from "lenis/react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "../i18n";
import { media } from "../lib/media";
import { videoGuard } from "../lib/protect";
import { ViewerContext, type Open, type ViewerItem } from "./viewer-context";
import styles from "./Viewer.module.css";

interface ViewerState {
    items: ViewerItem[];
    index: number;
}

// 看大图与播放短片共用一个原生 <dialog>：焦点圈定、Esc 关闭、背景不可操作都由浏览器负责
export function ViewerProvider({ children }: { children: ReactNode }) {
    const { t } = useI18n();
    const lenis = useLenis();
    const dialog = useRef<HTMLDialogElement>(null);
    const [state, setState] = useState<ViewerState | null>(null);

    const open = useCallback<Open>((items, index = 0) => setState({ items, index }), []);
    const close = useCallback(() => setState(null), []);
    const step = useCallback(
        (delta: number) =>
            setState(current =>
                current
                    ? { ...current, index: (current.index + delta + current.items.length) % current.items.length }
                    : current
            ),
        []
    );

    useEffect(() => {
        const element = dialog.current;
        if (!element) return;
        if (state && !element.open) {
            element.showModal();
            lenis?.stop();
        } else if (!state && element.open) {
            element.close();
        }
        if (!state) lenis?.start();
    }, [state, lenis]);

    const item = state?.items[state.index];
    const many = (state?.items.length ?? 0) > 1;

    return (
        <ViewerContext.Provider value={open}>
            {children}
            <dialog
                ref={dialog}
                className={styles.dialog}
                onClose={close}
                onClick={event => event.target === event.currentTarget && close()}
                onKeyDown={event => {
                    if (!many) return;
                    if (event.key === "ArrowRight") step(1);
                    if (event.key === "ArrowLeft") step(-1);
                }}
                aria-label={item?.kind === "video" ? item.title : item?.alt}
            >
                <AnimatePresence mode="wait">
                    {item && (
                        <motion.figure
                            key={`${state?.index}`}
                            className={styles.stage}
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        >
                            {item.kind === "video" ? (
                                <video
                                    className={styles.media}
                                    src={media(item.src)}
                                    poster={media(item.poster)}
                                    {...videoGuard}
                                    controls
                                    autoPlay
                                    playsInline
                                />
                            ) : (
                                <img
                                    className={styles.media}
                                    src={media(item.picture.src)}
                                    width={item.picture.width}
                                    height={item.picture.height}
                                    alt={item.alt}
                                />
                            )}
                            {(item.kind === "video" ? item.title : item.caption) && (
                                <figcaption className={styles.caption}>
                                    {item.kind === "video" ? item.title : item.caption}
                                    {many && (
                                        <span>
                                            {String((state?.index ?? 0) + 1).padStart(2, "0")} /{" "}
                                            {String(state?.items.length).padStart(2, "0")}
                                        </span>
                                    )}
                                </figcaption>
                            )}
                        </motion.figure>
                    )}
                </AnimatePresence>
                <button type="button" className={styles.close} onClick={close} aria-label={t.a11y.close}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M5 5l14 14M19 5L5 19" />
                    </svg>
                </button>
                {many && (
                    <>
                        <button
                            type="button"
                            className={`${styles.nav} ${styles.prev}`}
                            onClick={() => step(-1)}
                            aria-label={t.a11y.previous}
                        >
                            ←
                        </button>
                        <button
                            type="button"
                            className={`${styles.nav} ${styles.next}`}
                            onClick={() => step(1)}
                            aria-label={t.a11y.next}
                        >
                            →
                        </button>
                    </>
                )}
            </dialog>
        </ViewerContext.Provider>
    );
}
