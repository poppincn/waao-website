import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useViewer, type ViewerItem } from "../components/viewer-context";
import { posters } from "../content/media";
import { format, useI18n } from "../i18n";
import { useHydrated } from "../lib/hooks";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import ErrorBoundary from "./ErrorBoundary";
import styles from "./RingSection.module.css";

const MobileRing = lazy(() => import("./MobileRing"));

function supportsWebGL(): boolean {
    try {
        const canvas = document.createElement("canvas");
        return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
        return false;
    }
}

// 海外案例：十二张海报的三维环，手指拨动旋转、停下吸附到正对的一张，下方显示这张的片名
export default function RingSection() {
    const { t } = useI18n();
    const open = useViewer();
    const reduce = useReducedMotion();
    const hydrated = useHydrated();
    const host = useRef<HTMLDivElement>(null);
    // 快到这一屏才挂载 3D，离开较远就卸掉，把显存还给页面（手机上与视频、大图争内存）
    const near = useInView(host, { margin: "60% 0px" });
    const [webgl] = useState(() => (typeof window === "undefined" ? false : supportsWebGL()));
    const [ready, setReady] = useState(false);
    const [front, setFront] = useState(0);
    const [failed, setFailed] = useState(false);
    const use3d = hydrated && webgl && !reduce && !failed;

    const onReady = useCallback(() => setReady(true), []);
    const onLost = useCallback(() => setFailed(true), []);

    const gallery: ViewerItem[] = posters.map(poster => ({
        kind: "image",
        picture: poster.image,
        alt: format(t.global.poster, { title: poster.title }),
        caption: poster.title
    }));

    return (
        <Section tone="dark" className={styles.section} labelledBy="ring-title">
            <header className={styles.head}>
                <Kicker index={5} code={t.global.code} label={t.global.label} />
                <h2 id="ring-title" className={`display ${styles.title}`}>
                    {t.global.title}
                </h2>
                <p className="lead">{t.global.lead}</p>
            </header>

            <div ref={host} className={styles.stage}>
                {/* 3D 可用但离得远时留空：不渲染海报条，免得十二张原图在后台解码占内存 */}
                {use3d ? (
                    near && (
                        <motion.div
                            className={styles.canvas}
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: ready ? 1 : 0 }}
                            transition={{ duration: 1 }}
                        >
                            <ErrorBoundary fallback={null} onError={() => setFailed(true)}>
                                <Suspense fallback={null}>
                                    <MobileRing
                                        onReady={onReady}
                                        onLost={onLost}
                                        onOpen={index => open(gallery, index)}
                                        onFront={setFront}
                                    />
                                </Suspense>
                            </ErrorBoundary>
                        </motion.div>
                    )
                ) : (
                    <ul className={styles.strip}>
                        {posters.map((poster, index) => (
                            <li key={poster.title}>
                                <button
                                    type="button"
                                    aria-label={format(t.a11y.viewPoster, { title: poster.title })}
                                    onClick={() => open(gallery, index)}
                                >
                                    <img src={media(poster.image.src)} alt="" loading="lazy" decoding="async" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className={styles.now} aria-live="polite">
                <span className={styles.index}>
                    <b>{String(front + 1).padStart(2, "0")}</b> / {posters.length}
                </span>
                <AnimatePresence mode="wait">
                    <motion.strong
                        key={front}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.3 }}
                    >
                        {posters[front].title}
                    </motion.strong>
                </AnimatePresence>
            </div>
            <p className={styles.hint}>
                {use3d ? t.mobile.ringHint : format(t.global.count, { count: posters.length })}
            </p>
        </Section>
    );
}
