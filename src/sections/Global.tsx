import { motion, useInView, useReducedMotion, useScroll } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { RevealText } from "../components/Text";
import { useViewer, type ViewerItem } from "../components/viewer-context";
import { posters } from "../content/media";
import { format, useI18n } from "../i18n";
import { useHydrated } from "../lib/hooks";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./Global.module.css";

// three.js 与 R3F 体积较大，单独分包：首屏加载完、浏览器空闲时在后台预载（连同海报贴图），
// 离这一屏还有两屏时挂载并先画好一帧，滚到这里不会是一片空白
const loadRing = () => import("./PosterRing");
const PosterRing = lazy(loadRing);

function whenIdle(task: () => void): () => void {
    let cancelled = false;
    const run = () => {
        if (!cancelled) task();
    };
    const schedule = () => {
        if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 3000 });
        else window.setTimeout(run, 1000);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
        cancelled = true;
        window.removeEventListener("load", schedule);
    };
}

function supportsWebGL(): boolean {
    try {
        const canvas = document.createElement("canvas");
        return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
        return false;
    }
}

export default function Global() {
    const { t } = useI18n();
    const open = useViewer();
    const reduce = useReducedMotion();
    const hydrated = useHydrated();
    const track = useRef<HTMLDivElement>(null);
    const near = useInView(track, { once: true, margin: "200% 0px" });
    const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
    const [ready, setReady] = useState(false);
    const [webgl] = useState(() => (typeof window === "undefined" ? false : supportsWebGL()));
    const use3d = hydrated && webgl && !reduce;

    useEffect(() => {
        if (!use3d) return;
        return whenIdle(() => {
            // 预载失败不要紧，挂载时会照常再加载
            void loadRing().catch(() => {});
            void import("./poster-textures").then(textures => textures.preloadPosters()).catch(() => {});
        });
    }, [use3d]);

    const gallery: ViewerItem[] = posters.map(poster => ({
        kind: "image",
        picture: poster.image,
        alt: format(t.global.poster, { title: poster.title }),
        caption: poster.title
    }));

    return (
        <Section tone="dark" className={styles.global} labelledBy="global-title">
            <div ref={track} className={styles.track} data-mode={use3d ? "3d" : "grid"}>
                <div className={styles.stage}>
                    <header className={styles.head}>
                        <Kicker index={5} code={t.global.code} label={t.global.label} />
                        <RevealText id="global-title" className={`display ${styles.title}`} text={t.global.title} />
                        <p className="lead">{t.global.lead}</p>
                    </header>

                    {use3d && near && (
                        <motion.div
                            className={styles.canvas}
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: ready ? 1 : 0 }}
                            transition={{ duration: 1.2 }}
                        >
                            <Suspense fallback={null}>
                                <PosterRing
                                    progress={scrollYProgress}
                                    onReady={() => setReady(true)}
                                    onOpen={index => open(gallery, index)}
                                />
                            </Suspense>
                        </motion.div>
                    )}

                    {/* 同一组海报的 DOM 版本：没有 WebGL 或减少动态效果时直接展示；3D 时留给读屏与键盘使用 */}
                    <ul className={styles.grid}>
                        {posters.map((poster, index) => (
                            <li key={poster.title}>
                                <button
                                    type="button"
                                    data-cursor="play"
                                    aria-label={format(t.a11y.viewPoster, { title: poster.title })}
                                    onClick={() => open(gallery, index)}
                                >
                                    <img
                                        src={media(poster.image.src)}
                                        width={poster.image.width}
                                        height={poster.image.height}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </button>
                            </li>
                        ))}
                    </ul>

                    <footer className={styles.foot}>
                        <span>{format(t.global.count, { count: posters.length })}</span>
                        {use3d && <span className={styles.hint}>{t.global.hint}</span>}
                    </footer>
                </div>
            </div>
        </Section>
    );
}
