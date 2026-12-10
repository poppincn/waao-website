import { motion, useMotionValue, useMotionValueEvent, useSpring, useTransform, type PanInfo } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useViewer } from "../components/viewer-context";
import { world } from "../content/media";
import { useI18n } from "../i18n";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import { tiltX, useTap } from "./sense";
import styles from "./TiltPanorama.module.css";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

// 世界观全景：Rosa 王城的宽幅图按画框高度铺开，左右倾斜手机（或手指拖动）环顾整幅，下方小地图标出看到的位置
export default function TiltPanorama() {
    const { t } = useI18n();
    const open = useViewer();
    const frame = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState({ width: 390, height: 520 });
    const picture = world.kingdom;
    const imageWidth = (size.height * picture.width) / picture.height;
    const range = Math.max(1, imageWidth - size.width);
    const center = useRef(0.5);
    const pan = useMotionValue(0.5);
    const smooth = useSpring(pan, { stiffness: 80, damping: 20 });
    const x = useTransform(smooth, value => -value * range);
    const thumb = size.width / imageWidth;
    const thumbLeft = useTransform(smooth, value => `${value * (1 - thumb) * 100}%`);

    useEffect(() => {
        const element = frame.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) =>
            setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    // 倾斜在拖动定下的中心附近摆动，左右各能看到大半幅
    const follow = () => pan.set(clamp(center.current + tiltX.get() * 0.55));
    useMotionValueEvent(tiltX, "change", follow);

    const tap = useTap(() => open([{ kind: "image", picture, alt: t.world.kingdom }]));

    const onPan = (_event: unknown, info: PanInfo) => {
        center.current = clamp(center.current - info.delta.x / range);
        follow();
    };

    return (
        <Section tone="dark" className={styles.section} labelledBy="world-title">
            <header className={styles.head}>
                <Kicker index={4} code={t.world.code} label={t.world.label} />
                <p className={styles.project} aria-hidden="true">
                    {t.world.project}
                </p>
                <h2 id="world-title" className={`display ${styles.title}`}>
                    {t.world.title}
                </h2>
            </header>

            <motion.div ref={frame} className={styles.frame} onPan={onPan}>
                <motion.button
                    type="button"
                    className={styles.image}
                    style={{ x, width: imageWidth }}
                    aria-label={t.world.kingdom}
                    {...tap}
                >
                    <img
                        src={media(picture.src)}
                        width={picture.width}
                        height={picture.height}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                    />
                </motion.button>
                <span className={styles.vignette} />
                <p className={styles.hint}>
                    <i aria-hidden="true" />
                    {t.mobile.panHint}
                </p>
            </motion.div>

            <div className={styles.map} aria-hidden="true">
                <img src={media(picture.src)} alt="" loading="lazy" decoding="async" draggable={false} />
                <motion.span style={{ left: thumbLeft, width: `${thumb * 100}%` }} />
            </div>
            <p className={styles.caption}>{t.world.kingdom}</p>
        </Section>
    );
}
