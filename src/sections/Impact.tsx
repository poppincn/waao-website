import { motion } from "motion/react";
import Counter from "../components/Counter";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { impactCases } from "../content/media";
import { useI18n } from "../i18n";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./Impact.module.css";

// 三组爆款数据做成层叠卡片：往下滚时后一张盖住前一张
export default function Impact() {
    const { t } = useI18n();
    const open = useViewer();

    return (
        <Section id="works" tone="dark" className={styles.impact} labelledBy="impact-title">
            <header className={styles.head}>
                <Kicker index={2} code={t.impact.code} label={t.impact.label} />
                <RevealText id="impact-title" className="display" text={t.impact.title} />
                <p className="lead">{t.impact.lead}</p>
            </header>
            <div className={styles.cases}>
                {t.impact.cases.map((item, index) => {
                    const pictures = impactCases[index];
                    const gallery = pictures.map((picture, pictureIndex) => ({
                        kind: "image" as const,
                        picture,
                        alt: item.images[pictureIndex],
                        caption: item.images[pictureIndex]
                    }));
                    return (
                        <article
                            key={item.label}
                            className={styles.card}
                            data-shots={pictures.length}
                            style={{ top: `calc(12vh + ${index * 28}px)` }}
                        >
                            <div className={styles.figure}>
                                <p className={styles.index}>{String(index + 1).padStart(2, "0")} / 03</p>
                                <h3 className={styles.value}>
                                    <span className="sr-only">
                                        {item.label} {item.value}
                                        {item.unit}
                                    </span>
                                    <span aria-hidden="true">
                                        <Counter value={item.value} />
                                        <small>{item.unit}</small>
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
                                        // 三张截图时按宽高比分宽度，排成一样高
                                        style={
                                            pictures.length > 2
                                                ? { flexGrow: picture.width / picture.height }
                                                : undefined
                                        }
                                        whileHover={{ y: -8 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 24 }}
                                    >
                                        <img
                                            src={media(picture.src)}
                                            width={picture.width}
                                            height={picture.height}
                                            alt={item.images[pictureIndex]}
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
