import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useBlock, useBlockNumber } from "../cms/block-context";
import ErrorBoundary from "../components/ErrorBoundary";
import { RevealText } from "../components/Text";
import { useViewer, type ViewerItem } from "../components/viewer-context";
import { format, useI18n } from "../i18n";
import { useHydrated } from "../lib/hooks";
import { photo } from "../lib/picture";
import { Kicker } from "../lib/tone";
import { useVariantId } from "../lib/variant-context";
import { supportsWebGL } from "../lib/webgl";
import styles from "./GlobalMobile.module.css";

const loadRing = () => import("./MobileRing");
const MobileRing = lazy(loadRing);

// 手机版海外案例：全部海报排成三维环，手指拨动旋转、停下吸附到正对的一张，下方显示这张的片名
export default function GlobalMobile() {
    const { t } = useI18n();
    const block = useBlock("global");
    const { posters } = block;
    const number = useBlockNumber();
    const titleId = useVariantId("global-title");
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

    // 三维环的脚本（three.js，约 900 KB）还差三屏时先下载，滚到这里不用再等；没往下看的人不替他下载。贴图仍是快到这一屏才加载
    const soon = useInView(host, { margin: "300% 0px", once: true });
    useEffect(() => {
        if (use3d && soon) void loadRing().catch(() => {});
    }, [use3d, soon]);

    const onReady = useCallback(() => setReady(true), []);
    const onLost = useCallback(() => setFailed(true), []);

    const gallery: ViewerItem[] = posters.map(poster => ({
        kind: "image",
        picture: poster.image,
        alt: format(t.global.poster, { title: poster.title }),
        caption: poster.title
    }));

    return (
        <>
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText id={titleId} className={`display ${styles.title}`} text={block.title} />
                <p className="lead">{block.lead}</p>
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
                                        posters={posters}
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
                            <li key={index}>
                                <button
                                    type="button"
                                    aria-label={format(t.a11y.viewPoster, { title: poster.title })}
                                    onClick={() => open(gallery, index)}
                                >
                                    <img {...photo(poster.image, "60vw")} alt="" loading="lazy" decoding="async" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className={styles.now} aria-live="polite">
                <span className={styles.index}>
                    <b>{String(front + 1).padStart(2, "0")}</b>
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
            <p className={styles.hint}>{use3d ? t.mobile.ringHint : t.mobile.deckHint}</p>
        </>
    );
}
