import { motion, useScroll, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { journeySteps } from "../content/media";
import { useI18n } from "../i18n";
import { useNarrow } from "../lib/hooks";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./Journey.module.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

// 业务路径：区块钉在屏幕上，竖向滚动推动四个阶段横向走过
export default function Journey() {
    const { t } = useI18n();
    const open = useViewer();
    const narrow = useNarrow();
    const track = useRef<HTMLDivElement>(null);
    const row = useRef<HTMLOListElement>(null);
    const [travel, setTravel] = useState(0);
    const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
    const x = useTransform(scrollYProgress, [0, 1], [0, -travel]);
    const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);

    useIsomorphicLayoutEffect(() => {
        const element = row.current;
        if (!element || narrow) {
            setTravel(0);
            return;
        }
        const measure = () => setTravel(Math.max(0, element.scrollWidth - window.innerWidth));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        window.addEventListener("resize", measure);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, [narrow]);

    return (
        <Section tone="light" className={styles.journey} labelledBy="journey-title">
            <div
                ref={track}
                className={styles.track}
                style={narrow ? undefined : { height: `calc(100vh + ${travel}px)` }}
            >
                <div className={styles.sticky}>
                    <header className={styles.head}>
                        <Kicker index={3} code={t.journey.code} label={t.journey.label} />
                        <RevealText id="journey-title" className={`display ${styles.title}`} text={t.journey.title} />
                        <div className={styles.progress} aria-hidden="true">
                            <motion.span style={{ scaleX: fill }} />
                        </div>
                    </header>
                    <motion.ol ref={row} className={styles.row} style={narrow ? undefined : { x }}>
                        {t.journey.steps.map((step, index) => {
                            const pictures = journeySteps[index];
                            const gallery = pictures.map((picture, pictureIndex) => ({
                                kind: "image" as const,
                                picture,
                                alt: step.images[pictureIndex],
                                caption: step.images[pictureIndex]
                            }));
                            return (
                                <li key={step.code} className={styles.step}>
                                    <div className={styles.pictures} data-count={pictures.length}>
                                        {pictures.map((picture, pictureIndex) => (
                                            <button
                                                key={picture.src}
                                                type="button"
                                                data-cursor={t.cursor.view}
                                                onClick={() => open(gallery, pictureIndex)}
                                            >
                                                <img
                                                    src={media(picture.src)}
                                                    width={picture.width}
                                                    height={picture.height}
                                                    alt={step.images[pictureIndex]}
                                                    loading="lazy"
                                                    decoding="async"
                                                />
                                            </button>
                                        ))}
                                    </div>
                                    <p className={styles.code}>
                                        <b>{String(index + 1).padStart(2, "0")}</b> / {step.code}
                                    </p>
                                    <h3 className={styles.stepTitle}>{step.title}</h3>
                                    <p className={styles.text}>{step.text}</p>
                                </li>
                            );
                        })}
                    </motion.ol>
                </div>
            </div>
        </Section>
    );
}
