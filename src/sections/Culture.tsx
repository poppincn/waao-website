import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useBlock, useBlockNumber } from "../cms/block-context";
import PhotoCards from "../components/PhotoCards";
import { RevealText } from "../components/Text";
import { Kicker, Section } from "../lib/tone";
import styles from "./Culture.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

// 「本份 / 热情 / 创造」三个大字随滚动就位：两边的从外侧滑入，中间的从下方升起
function Values() {
    const block = useBlock("culture");
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
    const left = useTransform(scrollYProgress, [0, 1], ["-24%", "0%"]);
    const right = useTransform(scrollYProgress, [0, 1], ["24%", "0%"]);
    const rise = useTransform(scrollYProgress, [0, 1], ["40%", "0%"]);
    const motions = [{ x: left }, { y: rise }, { x: right }];

    return (
        <div ref={ref} className={styles.values}>
            <p className={styles.valuesLabel}>{block.valuesLabel}</p>
            <ul>
                {block.values.map((value, index) => (
                    <motion.li key={index} style={motions[index % motions.length]}>
                        {value}
                    </motion.li>
                ))}
            </ul>
        </div>
    );
}

export default function Culture() {
    const block = useBlock("culture");
    const number = useBlockNumber();

    return (
        <Section id="team" tone="dark" className={styles.culture} labelledBy="culture-title">
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText id="culture-title" className={`display ${styles.title}`} text={block.title} />
            </header>

            <div className={styles.overview}>
                <div>
                    <p className={styles.overviewLabel}>{block.overviewLabel}</p>
                    <h3 className={styles.overviewTitle}>{block.overviewTitle}</h3>
                </div>
                <div className={styles.paragraphs}>
                    {block.paragraphs.map((paragraph, index) => (
                        <motion.p
                            key={index}
                            data-reveal
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-10% 0px" }}
                            transition={{ delay: index * 0.08, duration: 0.9, ease }}
                        >
                            {paragraph}
                        </motion.p>
                    ))}
                </div>
            </div>

            {block.values.length > 0 && <Values />}

            <PhotoCards cards={block.moments} />
        </Section>
    );
}
