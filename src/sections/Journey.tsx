import { motion, useScroll, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { useBlock, useBlockNumber } from "../cms/block-context";
import type { BlockData } from "../cms/blocks";
import Deck from "../components/Deck";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { format, useI18n } from "../i18n";
import { Kicker, Section } from "../lib/tone";
import { Variant } from "../lib/variant";
import { useVariantId } from "../lib/variant-context";
import styles from "./Journey.module.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

type Step = BlockData<"journey">["steps"][number];

function gallery(step: Step) {
    return step.pictures.map(picture => ({
        kind: "image" as const,
        picture,
        alt: picture.alt,
        caption: picture.alt
    }));
}

// 手机版：四个阶段叠成一摞翻牌卡片，左右甩开看下一张
function JourneyDeck() {
    const { t } = useI18n();
    const block = useBlock("journey");
    const number = useBlockNumber();
    const titleId = useVariantId("journey-title");
    return (
        <>
            <header className={styles.deckHead}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText id={titleId} className={`display ${styles.title}`} text={block.title} />
            </header>
            <Deck
                cards={block.steps.map((step, index) => ({
                    key: String(index),
                    picture: step.pictures[0],
                    contain: step.pictures.length === 1,
                    label: format(t.a11y.viewPhoto, { title: step.title }),
                    gallery: gallery(step),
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
    const block = useBlock("journey");
    const number = useBlockNumber();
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
                        <Kicker index={number} code={block.code} label={block.label} />
                        <RevealText id={titleId} className={`display ${styles.title}`} text={block.title} />
                        <div className={styles.progress} aria-hidden="true">
                            <motion.span style={{ scaleX: fill }} />
                        </div>
                    </header>
                    <motion.ol ref={row} className={styles.row} style={{ x }}>
                        {block.steps.map((step, index) => {
                            const { pictures } = step;
                            return (
                                <li key={index} className={styles.step}>
                                    <div className={styles.pictures} data-count={pictures.length}>
                                        {pictures.map((picture, pictureIndex) => (
                                            <button
                                                key={picture.src}
                                                type="button"
                                                data-cursor="play"
                                                onClick={() => open(gallery(step), pictureIndex)}
                                            >
                                                <img
                                                    src={picture.src}
                                                    width={picture.width}
                                                    height={picture.height}
                                                    alt={picture.alt || step.title}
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
