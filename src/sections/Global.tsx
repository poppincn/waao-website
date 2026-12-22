import { motion, useInView, useReducedMotion, useScroll } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useBlock, useBlockNumber } from "../cms/block-context";
import ErrorBoundary from "../components/ErrorBoundary";
import { RevealText } from "../components/Text";
import { useViewer, type ViewerItem } from "../components/viewer-context";
import { format, useI18n } from "../i18n";
import { useHydrated } from "../lib/hooks";
import { photo } from "../lib/picture";
import { Kicker, Section } from "../lib/tone";
import { Variant } from "../lib/variant";
import { useVariantId } from "../lib/variant-context";
import { supportsWebGL } from "../lib/webgl";
import styles from "./Global.module.css";
import GlobalMobile from "./GlobalMobile";

// three.js 与 R3F 体积较大，单独分包：首屏加载完、浏览器空闲时在后台预载（连同海报贴图），
// 离这一屏还有一屏半时挂载并先画好一帧，滚到这里不会是一片空白；离开同样远就卸载，把显存还给页面
const loadRing = () => import("./PosterRing");
const PosterRing = lazy(loadRing);

// 电脑版：区块钉住，滚动带着三维海报环转一圈
function GlobalRing() {
    const { t } = useI18n();
    const block = useBlock("global");
    const { posters } = block;
    const number = useBlockNumber();
    const titleId = useVariantId("global-title");
    const open = useViewer();
    const reduce = useReducedMotion();
    const hydrated = useHydrated();
    const track = useRef<HTMLDivElement>(null);
    // 快到这一屏才挂载 3D，离开同样远就卸载：不然之后整页都背着一个 WebGL 上下文和十二张贴图
    const near = useInView(track, { margin: "150% 0px" });
    const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
    const [ready, setReady] = useState(false);
    const [webgl] = useState(() => (typeof window === "undefined" ? false : supportsWebGL()));
    // 3D 出错（脚本加载失败、建不起 WebGL）或上下文丢失：退回普通海报网格，不让整页跟着卸载
    const [failed, setFailed] = useState(false);
    const use3d = hydrated && webgl && !reduce && !failed;
    const onLost = useCallback(() => setFailed(true), []);

    // 脚本与贴图还差几屏时先准备好，滚到这里不用再等；没往下看的人不替他下载
    const soon = useInView(track, { margin: "500% 0px", once: true });
    useEffect(() => {
        if (!use3d || !soon) return;
        // 预载失败不要紧，挂载时会照常再加载
        void loadRing().catch(() => {});
        void import("./poster-textures")
            .then(({ maxTexture, warmPosterTextures }) => warmPosterTextures(posters, maxTexture.desktop))
            .catch(() => {});
    }, [use3d, soon, posters]);

    const gallery: ViewerItem[] = posters.map(poster => ({
        kind: "image",
        picture: poster.image,
        alt: format(t.global.poster, { title: poster.title }),
        caption: poster.title
    }));

    return (
        <div ref={track} className={styles.track} data-mode={use3d ? "3d" : "grid"}>
            <div className={styles.stage}>
                <header className={styles.head}>
                    <Kicker index={number} code={block.code} label={block.label} />
                    <RevealText id={titleId} className={`display ${styles.title}`} text={block.title} />
                    <p className="lead">{block.lead}</p>
                </header>

                {use3d && near && (
                    <motion.div
                        className={styles.canvas}
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: ready ? 1 : 0 }}
                        transition={{ duration: 1.2 }}
                    >
                        <ErrorBoundary fallback={null} onError={onLost}>
                            <Suspense fallback={null}>
                                <PosterRing
                                    posters={posters}
                                    progress={scrollYProgress}
                                    onReady={setReady}
                                    onOpen={index => open(gallery, index)}
                                    onLost={onLost}
                                />
                            </Suspense>
                        </ErrorBoundary>
                    </motion.div>
                )}

                {/* 同一组海报的 DOM 版本：没有 WebGL 或减少动态效果时直接展示；3D 时留给读屏与键盘使用 */}
                <ul className={styles.grid}>
                    {posters.map((poster, index) => (
                        <li key={index}>
                            <button
                                type="button"
                                data-cursor="play"
                                aria-label={format(t.a11y.viewPoster, { title: poster.title })}
                                onClick={() => open(gallery, index)}
                            >
                                <img
                                    {...photo(poster.image, "(width < 820px) 45vw, 200px")}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                />
                            </button>
                        </li>
                    ))}
                </ul>

                <footer className={styles.foot}>{use3d && <span className={styles.hint}>{t.global.hint}</span>}</footer>
            </div>
        </div>
    );
}

export default function Global() {
    return (
        <Section tone="dark" className={styles.global} labelledBy="global-title">
            <Variant narrow={<GlobalMobile />} wide={<GlobalRing />} />
        </Section>
    );
}
