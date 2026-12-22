import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useBlock, useBlockNumber, useHeading } from "../cms/block-context";
import Facts from "../components/Facts";
import { useI18n } from "../i18n";
import { Kicker, Section } from "../lib/tone";
import styles from "./Work.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

// 有两张主视觉时，片名里的 & 正好落在两张图的接缝上
function Title({ as: Tag, title, seam }: { as: "h1" | "h2"; title: string; seam: boolean }) {
    const [left, right] = title.split(/\s*&\s*/);
    const split = seam && !!right;
    return (
        <Tag id="work-title" className={`display ${styles.title}`} data-seam={split || undefined}>
            {split ? (
                <>
                    <span>{left}</span> <i>&amp;</i> <span>{right}</span>
                </>
            ) : (
                title
            )}
        </Tag>
    );
}

// 两张主视觉时左右各半，进场从上下错开合拢，往下滚又朝相反方向错开
function Stage() {
    const block = useBlock("work");
    const number = useBlockNumber();
    const heading = useHeading();
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
    const down = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
    const up = useTransform(scrollYProgress, [0, 1], ["0%", "-14%"]);
    const pair = block.pictures.length > 1;

    return (
        <div ref={ref} className={styles.stage} data-pair={pair || undefined}>
            {block.pictures.map((picture, index) => (
                <motion.div key={picture.src} className={styles.half} style={{ y: index ? up : down }}>
                    <motion.img
                        src={picture.src}
                        width={picture.width}
                        height={picture.height}
                        alt={picture.alt}
                        data-reveal
                        initial={pair ? { y: index ? "18%" : "-18%", scale: 1.12 } : { scale: 1.12 }}
                        animate={{ y: "0%", scale: 1 }}
                        transition={{ duration: 1.6, ease }}
                        fetchPriority="high"
                    />
                </motion.div>
            ))}
            <div className={styles.caption}>
                <Kicker index={number} code={block.code} label={block.label} />
                <Title as={heading} title={block.title} seam={pair} />
            </div>
        </div>
    );
}

export default function Work() {
    const { t } = useI18n();
    const block = useBlock("work");

    return (
        <Section tone="dark" className={styles.work} labelledBy="work-title">
            <Stage />
            <div className={styles.sheet}>
                <p className={styles.line}>{block.line}</p>
                <Facts facts={block.facts} />
            </div>
            {block.synopsis.length > 0 && (
                <div className={styles.synopsis}>
                    <h2>{t.works.synopsis}</h2>
                    <div>
                        {block.synopsis.map((paragraph, index) => (
                            <motion.p
                                key={index}
                                data-reveal
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: "-8% 0px" }}
                                transition={{ delay: index * 0.08, duration: 0.9, ease }}
                            >
                                {paragraph}
                            </motion.p>
                        ))}
                    </div>
                </div>
            )}
        </Section>
    );
}
