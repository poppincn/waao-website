import {
    animate,
    motion,
    useInView,
    useMotionValue,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform,
    type MotionValue,
    type PanInfo
} from "motion/react";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useBlock } from "../cms/block-context";
import Wordmark from "../components/Wordmark";
import { useViewer } from "../components/viewer-context";
import { brandName } from "../content/brand";
import { format, useI18n } from "../i18n";
import { atWidth } from "../lib/picture";
import { videoGuard } from "../lib/protect";
import { ToneContext } from "../lib/tone-context";
import { buzz, enableTilt, tiltX, tiltY, useTap, useTiltState } from "../lib/sense";
import { useVariantId } from "../lib/variant-context";
import styles from "./HeroClips.module.css";

// 微信内置浏览器（尤其 iOS）不认 autoplay，要在 WeixinJSBridgeReady 或第一次触摸时手动 play()
function useWeChatKick(play: () => void) {
    useEffect(() => {
        const kick = () => play();
        document.addEventListener("WeixinJSBridgeReady", kick);
        window.addEventListener("touchstart", kick, { once: true, passive: true });
        return () => {
            document.removeEventListener("WeixinJSBridgeReady", kick);
            window.removeEventListener("touchstart", kick);
        };
    }, [play]);
}

const wechatInline = { "x5-playsinline": "true", "webkit-playsinline": "true" } as Record<string, string>;

function Bar({ state, progress }: { state: "done" | "now" | "next"; progress: MotionValue<number> }) {
    return (
        <span className={styles.bar}>
            <motion.i
                style={{
                    scaleX: state === "now" ? progress : state === "done" ? 1 : 0
                }}
            />
        </span>
    );
}

// 手机版开场：三部作品的竖屏片花铺满整屏，像短剧 App 一样自动轮播，左右滑切换，点按看完整版，上滑进入正文
export default function HeroClips() {
    const { t } = useI18n();
    const block = useBlock("hero");
    const { films } = block;
    const open = useViewer();
    const reduce = useReducedMotion();
    const setTone = useContext(ToneContext);
    const tilt = useTiltState();
    const section = useRef<HTMLDivElement>(null);
    const titleId = useVariantId("hero-title");
    const stage = useRef<HTMLDivElement>(null);
    const videos = useRef<(HTMLVideoElement | null)[]>([]);
    const [index, setIndex] = useState(0);
    const [width, setWidth] = useState(390);
    const dragging = useRef(false);
    const x = useMotionValue(0);
    const progress = useMotionValue(0);
    // 首屏一开始就在视口里，初值取 true，视频地址不用等观察器回报才挂上
    const visible = useInView(section, { initial: true });
    const active = useInView(section, { margin: "-50% 0px -50% 0px" });

    // 倾斜视差：画面与字标朝相反方向轻移
    const tiltSpringX = useSpring(tiltX, { stiffness: 120, damping: 20 });
    const tiltSpringY = useSpring(tiltY, { stiffness: 120, damping: 20 });
    const filmX = useTransform(tiltSpringX, value => value * -18);
    const filmY = useTransform(tiltSpringY, value => value * -14);
    const copyX = useTransform(tiltSpringX, value => value * 10);
    const copyY = useTransform(tiltSpringY, value => value * 8);

    // 上滑离开时，整屏片花收成一张圆角卡片沉下去
    const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
    const stageScale = useTransform(scrollYProgress, [0, 1], [1, 0.86]);
    const stageRadius = useTransform(scrollYProgress, [0, 0.4], [0, 32]);
    const stageDim = useTransform(scrollYProgress, [0, 1], [0, 0.6]);
    const copyOpacity = useTransform(scrollYProgress, [0, 0.35], [1, 0]);

    useEffect(() => {
        if (active) setTone("dark");
    }, [active, setTone]);

    useEffect(() => {
        const element = stage.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    // 切到第 index 部：位移过去，从头播放，其他暂停
    useEffect(() => {
        void animate(x, -index * width, { type: "spring", stiffness: 260, damping: 34 });
    }, [index, width, x]);

    const play = useCallback(() => {
        videos.current.forEach((video, current) => {
            if (!video) return;
            if (current === index && visible) void video.play().catch(() => {});
            else video.pause();
        });
    }, [index, visible]);

    useEffect(() => {
        const video = videos.current[index];
        if (video) video.currentTime = 0;
        progress.set(0);
    }, [index, progress]);

    useEffect(play, [play]);

    // 摘掉地址的视频要再 load() 一次，已缓冲的画面才会真正释放
    useEffect(() => {
        videos.current.forEach(video => {
            if (video && !video.getAttribute("src") && video.networkState !== video.NETWORK_EMPTY) video.load();
        });
    }, [index, visible]);
    useWeChatKick(play);

    // 顶部进度条跟着当前片花的播放进度走
    useEffect(() => {
        let frame = 0;
        const tick = () => {
            const video = videos.current[index];
            if (video && video.duration) progress.set(video.currentTime / video.duration);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [index, progress]);

    const count = films.length;
    const go = useCallback(
        (next: number) => {
            setIndex(current => {
                const target = (next + count) % count;
                if (target !== current) buzz(10);
                return target;
            });
        },
        [count]
    );

    const onDragEnd = (_event: unknown, info: PanInfo) => {
        dragging.current = false;
        const swipe = Math.abs(info.offset.x) > width * 0.18 || Math.abs(info.velocity.x) > 420;
        if (swipe && info.offset.x < 0 && index < films.length - 1) go(index + 1);
        else if (swipe && info.offset.x > 0 && index > 0) go(index - 1);
        else void animate(x, -index * width, { type: "spring", stiffness: 260, damping: 34 });
    };

    const film = films[index];
    const playFull = () =>
        open([{ kind: "video", src: film.video, poster: atWidth(film.poster, 960), title: film.title }]);
    const tap = useTap(playFull);

    return (
        <>
            <div ref={section} className={styles.hero}>
                <motion.div
                    ref={stage}
                    className={styles.stage}
                    style={{ scale: stageScale, borderRadius: stageRadius }}
                >
                    <motion.div
                        className={styles.track}
                        style={{ x, ["--count" as string]: films.length }}
                        drag="x"
                        dragDirectionLock
                        dragConstraints={{ left: -(films.length - 1) * width, right: 0 }}
                        dragElastic={0.16}
                        dragMomentum={false}
                        onDragStart={() => {
                            dragging.current = true;
                        }}
                        onDragEnd={onDragEnd}
                        {...tap}
                    >
                        {films.map((item, current) => (
                            <div key={current} className={styles.slide}>
                                <motion.video
                                    ref={(element: HTMLVideoElement | null) => {
                                        videos.current[current] = element;
                                    }}
                                    // 只给当前与下一部挂上视频地址，其余只显示封面；滚出首屏后全部卸下，省内存与流量
                                    src={
                                        visible && (current === index || current === (index + 1) % films.length)
                                            ? item.loop || undefined
                                            : undefined
                                    }
                                    poster={atWidth(item.loopPoster, 960)}
                                    {...videoGuard}
                                    {...wechatInline}
                                    muted
                                    playsInline
                                    loop={!!reduce}
                                    autoPlay={current === 0 && !reduce}
                                    preload={current === index ? "auto" : "metadata"}
                                    onEnded={() => {
                                        if (!dragging.current) go(index + 1);
                                    }}
                                    style={{ x: filmX, y: filmY }}
                                    aria-hidden="true"
                                    tabIndex={-1}
                                />
                            </div>
                        ))}
                    </motion.div>

                    <motion.span className={styles.dim} style={{ opacity: stageDim }} />
                    <span className={styles.shadeTop} />
                    <span className={styles.shadeBottom} />

                    <div className={styles.bars}>
                        {films.map((_, current) => (
                            <Bar
                                key={current}
                                progress={progress}
                                state={current < index ? "done" : current === index ? "now" : "next"}
                            />
                        ))}
                    </div>

                    {tilt === "needs-permission" && (
                        <button type="button" className={styles.motion} onClick={() => void enableTilt()}>
                            <span aria-hidden="true">◎</span>
                            {t.mobile.motionOn}
                        </button>
                    )}

                    <motion.div className={styles.copy} style={{ x: copyX, y: copyY, opacity: copyOpacity }}>
                        <p className={styles.kicker}>{block.kicker}</p>
                        <h1 id={titleId} className={styles.title}>
                            <Wordmark title={`${brandName} WAAO`} animate />
                        </h1>
                        <p className={styles.name} lang="zh-CN">
                            {brandName}
                        </p>
                        <p className={styles.pillars}>
                            {block.pillars.map((pillar, current) => (
                                <span key={index}>
                                    {current > 0 && <i aria-hidden="true">·</i>}
                                    {pillar}
                                </span>
                            ))}
                        </p>
                    </motion.div>

                    <motion.div className={styles.foot} style={{ opacity: copyOpacity }}>
                        <motion.button
                            key={index}
                            type="button"
                            className={styles.clip}
                            aria-label={format(t.a11y.playFilm, { title: film.title })}
                            onClick={playFull}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        >
                            <span>{film.code}</span>
                            <strong>{film.title}</strong>
                            <em>
                                <b aria-hidden="true">▶</b>
                                {t.mobile.watchFull}
                            </em>
                        </motion.button>
                        <p className={styles.swipe} aria-hidden="true">
                            <motion.i
                                animate={reduce ? undefined : { y: [4, -4, 4] }}
                                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                            />
                            {t.mobile.swipeUp}
                        </p>
                    </motion.div>
                </motion.div>
            </div>
            <div className={styles.reel}>
                <p className="kicker">
                    <b>00</b>SHOWREEL<span>/ {t.nav.works}</span>
                </p>
                <p className={styles.description}>{block.description}</p>
            </div>
        </>
    );
}
