import { motion, useScroll, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import Deck from "../components/Deck";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { journeySteps } from "../content/media";
import { format, useI18n } from "../i18n";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import { Variant } from "../lib/variant";
import { useVariantId } from "../lib/variant-context";
import styles from "./Journey.module.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

function gallery(step: { images: readonly string[] }, index: number) {
    return journeySteps[index].map((picture, pictureIndex) => ({
        kind: "image" as const,
        picture,
        alt: step.images[pictureIndex],
        caption: step.images[pictureIndex]
    }));
}

// 手机版：四个阶段叠成一摞翻牌卡片，左右甩开看下一张
function JourneyDeck() {
    const { t } = useI18n();
    const titleId = useVariantId("journey-title");
    return (
        <>
            <header className={styles.deckHead}>
                <Kicker index={3} code={t.journey.code} label={t.journey.label} />
                <RevealText id={titleId} className={`display ${styles.title}`} text={t.journey.title} />
            </header>
            <Deck
                cards={t.journey.steps.map((step, index) => ({
                    key: step.code,
                    picture: journeySteps[index][0],
                    contain: journeySteps[index].length === 1,
                    label: format(t.a11y.viewPhoto, { title: step.title }),
                    gallery: gallery(step, index),
                    body: (
                        <>
                            <p className={styles.code}>
                                <b>{String(index + 1).padStart(2, "0")}</b> / {step.code}
                            </p>
                            <h3 className={styles.stepTitle}>{step.title}</h3>
                            <p className={styles.text}>{step.text}</p>
                        </>
                    )
                }))}
            />
        </>
    );
}

// 电脑版：区块钉在屏幕上，竖向滚动推动四个阶段横向走过
function JourneyRow() {
    const { t } = useI18n();
    const open = useViewer();
    const titleId = useVariantId("journey-title");
    const track = useRef<HTMLDivElement>(null);
    const row = useRef<HTMLOListElement>(null);
    const [travel, setTravel] = useState(0);
    const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
    const x = useTransform(scrollYProgress, [0, 1], [0, -travel]);
    const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);

    useIsomorphicLayoutEffect(() => {
        const element = row.current;
        if (!element) return;
        const measure = () => setTravel(Math.max(0, element.scrollWidth - window.innerWidth));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        window.addEventListener("resize", measure);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, []);

    return (
        <>
            <div ref={track} className={styles.track} style={{ height: `calc(100vh + ${travel}px)` }}>
                <div className={styles.sticky}>
                    <header className={styles.head}>
                        <Kicker index={3} code={t.journey.code} label={t.journey.label} />
                        <RevealText id={titleId} className={`display ${styles.title}`} text={t.journey.title} />
                        <div className={styles.progress} aria-hidden="true">
                            <motion.span style={{ scaleX: fill }} />
                        </div>
                    </header>
                    <motion.ol ref={row} className={styles.row} style={{ x }}>
                        {t.journey.steps.map((step, index) => {
                            const pictures = journeySteps[index];
                            return (
                                <li key={step.code} className={styles.step}>
                                    <div className={styles.pictures} data-count={pictures.length}>
                                        {pictures.map((picture, pictureIndex) => (
                                            <button
                                                key={picture.src}
                                                type="button"
                                                data-cursor="play"
                                                onClick={() => open(gallery(step, index), pictureIndex)}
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
        </>
    );
}

export default function Journey() {
    return (
        <Section tone="light" className={styles.journey} labelledBy="journey-title">
            <Variant narrow={<JourneyDeck />} wide={<JourneyRow />} />
        </Section>
    );
}
