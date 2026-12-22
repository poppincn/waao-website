import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useBlock, useBlockNumber, useHeading } from "../cms/block-context";
import Facts from "../components/Facts";
import { RevealText, ScrubText } from "../components/Text";
import { cover } from "../lib/picture";
import { Kicker, Section } from "../lib/tone";
import styles from "./Profile.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

function Photo() {
    const { picture } = useBlock("profile");
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
    const y = useTransform(scrollYProgress, [0, 1], ["-7%", "7%"]);
    return (
        <figure ref={ref} className={styles.photo}>
            <motion.img
                {...cover(picture, "90vw", "84vh")}
                alt={picture.alt}
                style={{ y }}
                loading="lazy"
                decoding="async"
            />
        </figure>
    );
}

export default function Profile() {
    const block = useBlock("profile");
    const number = useBlockNumber();
    const heading = useHeading();

    return (
        <Section tone="light" className={styles.profile} labelledBy="profile-title">
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText as={heading} id="profile-title" className={`display ${styles.title}`} text={block.title} />
            </header>
            <ScrubText as="p" className={styles.statement} text={block.statement} />
            <Photo />
            <div className={styles.grid}>
                {block.facts.some(({ value }) => value) && (
                    <div className={styles.column}>
                        <h2>{block.factsTitle}</h2>
                        <Facts facts={block.facts} rows />
                    </div>
                )}
                {block.honours.length > 0 && (
                    <div className={styles.column}>
                        <h2>{block.honoursTitle}</h2>
                        <ol className={styles.honours}>
                            {block.honours.map((honour, index) => (
                                <motion.li
                                    key={index}
                                    data-reveal
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, margin: "-8% 0px" }}
                                    transition={{ delay: index * 0.08, duration: 0.9, ease }}
                                >
                                    <time>{honour.year}</time>
                                    <div>
                                        <h3>{honour.title}</h3>
                                        {honour.note && <p>{honour.note}</p>}
                                    </div>
                                </motion.li>
                            ))}
                        </ol>
                    </div>
                )}
            </div>
        </Section>
    );
}
