import { motion } from "motion/react";
import { useBlock, useBlockNumber } from "../cms/block-context";
import type { Picture } from "../cms/fields";
import Counter from "../components/Counter";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { photo } from "../lib/picture";
import { Kicker, Section } from "../lib/tone";
import styles from "./Impact.module.css";

// 竖图按原来的大小显示，最高不超过 60vh（见样式里的 .shot img）
const naturalSize = ({ width, height }: Picture) => `min(${width}px, calc(60vh * ${(width / height).toFixed(3)}))`;

// 爆款数据做成层叠卡片：有多组时往下滚，后一张盖住前一张；只有一组时不再计数，也不吸顶
export default function Impact() {
    const block = useBlock("impact");
    const number = useBlockNumber();
    const open = useViewer();
    const total = block.cases.length;

    return (
        <Section id="works" tone="dark" className={styles.impact} labelledBy="impact-title">
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText id="impact-title" className="display" text={block.title} />
                <p className="lead">{block.lead}</p>
            </header>
            <div className={styles.cases}>
                {block.cases.map((item, index) => {
                    const { pictures } = item;
                    // 只有一张横向宽图时改为上下排布：数据在上，截图占满卡片宽度
                    const wide = pictures.length === 1 && pictures[0].width > pictures[0].height * 1.4;
                    const gallery = pictures.map(picture => ({
                        kind: "image" as const,
                        picture,
                        alt: picture.alt,
                        caption: picture.alt
                    }));
                    return (
                        <article
                            key={index}
                            className={styles.card}
                            data-wide={wide || undefined}
                            style={total > 1 ? { top: `calc(12vh + ${index * 28}px)` } : undefined}
                        >
                            <div className={styles.figure}>
                                {total > 1 && (
                                    <p className={styles.index}>
                                        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                                    </p>
                                )}
                                <h3 className={styles.value}>
                                    <span className="sr-only">
                                        {item.label} {item.prefix} {item.value}
                                        {item.unit}
                                    </span>
                                    <span aria-hidden="true">
                                        {item.prefix && <small className={styles.prefix}>{item.prefix}</small>}
                                        <Counter value={item.value} />
                                        {item.unit && <small>{item.unit}</small>}
                                    </span>
                                </h3>
                                <p className={styles.label}>{item.label}</p>
                                {item.note && <p className={styles.note}>{item.note}</p>}
                                {item.stats.length > 0 && (
                                    <dl className={styles.stats}>
                                        {item.stats.map(stat => (
                                            <div key={stat.label}>
                                                <dt>{stat.label}</dt>
                                                <dd>{stat.value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </div>
                            <div className={styles.shots} data-count={pictures.length}>
                                {pictures.map((picture, pictureIndex) => (
                                    <motion.button
                                        key={picture.src}
                                        type="button"
                                        className={styles.shot}
                                        data-cursor="play"
                                        onClick={() => open(gallery, pictureIndex)}
                                        whileHover={wide ? undefined : { y: -8 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 24 }}
                                    >
                                        <img
                                            {...photo(picture, wide ? "92vw" : naturalSize(picture))}
                                            alt={picture.alt}
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    </motion.button>
                                ))}
                            </div>
                        </article>
                    );
                })}
            </div>
        </Section>
    );
}
