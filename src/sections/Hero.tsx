import { motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useContext, useEffect, useRef } from "react";
import { useBlock } from "../cms/block-context";
import Wordmark from "../components/Wordmark";
import { useViewer } from "../components/viewer-context";
import { brandName } from "../content/brand";
import { format, useI18n } from "../i18n";
import { useHydrated, useNarrow } from "../lib/hooks";
import { atWidth } from "../lib/picture";
import { videoGuard } from "../lib/protect";
import { ToneContext } from "../lib/tone-context";
import { Variant } from "../lib/variant";
import { useVariantId } from "../lib/variant-context";
import styles from "./Hero.module.css";
import HeroClips from "./HeroClips";

interface FilmProps {
    index: number;
    progress: MotionValue<number>;
    narrow: boolean;
}

// 三部短片先铺满整屏做背景，随滚动收拢成三张可播放的竖版卡片
function Film({ index, progress, narrow }: FilmProps) {
    const { t } = useI18n();
    const open = useViewer();
    const reduce = useReducedMotion();
    const film = useBlock("hero").films[index];
    // 预渲染的 HTML 里不带视频地址：手机上这一套是隐藏的，不能让它在水合前先下载视频
    const hydrated = useHydrated();
    const [top, bottom, side] = narrow ? [34, 16, 2.5] : [24, 13, 3];
    const clipPath = useTransform(
        progress,
        [0.04, 0.55],
        ["inset(0% 0% 0% 0% round 0px)", `inset(${top}% ${side}% ${bottom}% ${side}% round ${narrow ? 12 : 20}px)`]
    );
    const shade = useTransform(progress, [0.04, 0.55], [0.5, 0.08]);
    const metaOpacity = useTransform(progress, [0.42, 0.62], [0, 1]);
    const metaY = useTransform(progress, [0.42, 0.62], [24, 0]);

    return (
        <div className={styles.column}>
            <motion.button
                type="button"
                className={styles.film}
                style={{ clipPath }}
                data-cursor="play"
                aria-label={format(t.a11y.playFilm, { title: film.title })}
                onClick={() =>
                    open([{ kind: "video", src: film.video, poster: atWidth(film.poster, 1600), title: film.title }])
                }
            >
                <video
                    src={hydrated ? film.loop || undefined : undefined}
                    poster={atWidth(film.loopPoster, 960)}
                    {...videoGuard}
                    muted
                    loop
                    playsInline
                    autoPlay={!reduce}
                    preload="metadata"
                    aria-hidden="true"
                    tabIndex={-1}
                />
                <motion.span className={styles.shade} style={{ opacity: shade }} />
            </motion.button>
            <motion.p className={styles.meta} style={{ opacity: metaOpacity, y: metaY }} aria-hidden="true">
                <span>{film.code}</span>
                <strong>{film.title}</strong>
            </motion.p>
        </div>
    );
}

// 电脑版开场：三部短片并排铺满，随滚动收拢成三张卡片
function HeroReel() {
    const { t } = useI18n();
    const block = useBlock("hero");
    const ref = useRef<HTMLDivElement>(null);
    const titleId = useVariantId("hero-title");
    const narrow = useNarrow();
    const setTone = useContext(ToneContext);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
    const copyOpacity = useTransform(scrollYProgress, [0, 0.28], [1, 0]);
    const copyScale = useTransform(scrollYProgress, [0, 0.34], [1, 0.88]);
    const copyY = useTransform(scrollYProgress, [0, 0.34], [0, -72]);
    const introOpacity = useTransform(scrollYProgress, [0.4, 0.6], [0, 1]);
    const introY = useTransform(scrollYProgress, [0.4, 0.6], [24, 0]);
    const hintOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0]);
    const visible = useInView(ref);
    const active = useInView(ref, { margin: "-50% 0px -50% 0px" });

    useEffect(() => {
        if (active) setTone("dark");
    }, [active, setTone]);

    // 首屏离开视口后暂停短片，省电省流量
    useEffect(() => {
        const videos = ref.current?.querySelectorAll("video") ?? [];
        for (const video of videos) {
            if (visible && video.autoplay) void video.play().catch(() => {});
            else video.pause();
        }
    }, [visible]);

    return (
        <div ref={ref} className={styles.hero}>
            <div className={styles.stage}>
                <div className={styles.films}>
                    {block.films.map((_, index) => (
                        <Film key={index} index={index} progress={scrollYProgress} narrow={narrow} />
                    ))}
                </div>
                <motion.div className={styles.copy} style={{ opacity: copyOpacity, scale: copyScale, y: copyY }}>
                    <motion.p
                        className={styles.kicker}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 0.8 }}
                    >
                        {block.kicker}
                    </motion.p>
                    <h1 id={titleId} className={styles.title}>
                        <Wordmark title={`${brandName} WAAO`} animate />
                    </h1>
                    <motion.p
                        className={styles.name}
                        lang="zh-CN"
                        initial={{ opacity: 0, letterSpacing: "1.4em" }}
                        animate={{ opacity: 1, letterSpacing: "0.62em" }}
                        transition={{ delay: 0.85, duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
                    >
                        {brandName}
                    </motion.p>
                    <motion.p
                        className={styles.pillars}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1.15, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    >
                        {block.pillars.map((pillar, index) => (
                            <span key={index}>
                                {index > 0 && <i aria-hidden="true">·</i>}
                                {pillar}
                            </span>
                        ))}
                    </motion.p>
                </motion.div>
                <motion.div className={styles.intro} style={{ opacity: introOpacity, y: introY }}>
                    <p className="kicker">
                        <b>00</b>SHOWREEL<span>/ {t.nav.works}</span>
                    </p>
                    <p className={styles.description}>{block.description}</p>
                </motion.div>
                <motion.p className={styles.hint} style={{ opacity: hintOpacity }} aria-hidden="true">
                    <span />
                    {t.hero.scroll}
                </motion.p>
            </div>
        </div>
    );
}

// 首屏：手机上是竖屏片花轮播，电脑上是三部短片并排收拢
export default function Hero() {
    return (
        <section id="top" aria-labelledby="hero-title">
            <Variant narrow={<HeroClips />} wide={<HeroReel />} />
        </section>
    );
}
