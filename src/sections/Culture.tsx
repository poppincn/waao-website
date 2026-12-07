import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { cultureMoments } from "../content/media";
import { format, useI18n } from "../i18n";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./Culture.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

// 「本份 / 热情 / 创造」三个大字随滚动就位：两边的从外侧滑入，中间的从下方升起
function Values() {
    const { t } = useI18n();
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
    const left = useTransform(scrollYProgress, [0, 1], ["-24%", "0%"]);
    const right = useTransform(scrollYProgress, [0, 1], ["24%", "0%"]);
    const rise = useTransform(scrollYProgress, [0, 1], ["40%", "0%"]);
    const motions = [{ x: left }, { y: rise }, { x: right }];

    return (
        <div ref={ref} className={styles.values}>
            <p className={styles.valuesLabel}>{t.culture.valuesLabel}</p>
            <ul>
                {t.culture.values.map((value, index) => (
                    <motion.li key={value} style={motions[index % motions.length]}>
                        {value}
                    </motion.li>
                ))}
            </ul>
        </div>
    );
}

export default function Culture() {
    const { t } = useI18n();
    const open = useViewer();

    return (
        <Section id="team" tone="dark" className={styles.culture} labelledBy="culture-title">
            <header className={styles.head}>
                <Kicker index={7} code={t.culture.code} label={t.culture.label} />
                <RevealText id="culture-title" className={`display ${styles.title}`} text={t.culture.title} />
            </header>

            <div className={styles.overview}>
                <div>
                    <p className={styles.overviewLabel}>{t.culture.overviewLabel}</p>
                    <h3 className={styles.overviewTitle}>{t.culture.overviewTitle}</h3>
                </div>
                <div className={styles.paragraphs}>
                    {t.culture.paragraphs.map((paragraph, index) => (
                        <motion.p
                            key={paragraph}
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

            <Values />

            <ul className={styles.moments}>
                {t.culture.moments.map((title, index) => {
                    const pictures = cultureMoments[index];
                    const gallery = pictures.map((picture, pictureIndex) => ({
                        kind: "image" as const,
                        picture,
                        alt: format(t.culture.photo, { title, index: pictureIndex + 1 }),
                        caption: title
                    }));
                    return (
                        <motion.li
                            key={title}
                            data-reveal
                            initial={{ opacity: 0, y: 48 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-10% 0px" }}
                            transition={{ delay: index * 0.1, duration: 1, ease }}
                        >
                            <button
                                type="button"
                                className={styles.moment}
                                data-cursor={t.cursor.view}
                                aria-label={format(t.a11y.viewPhoto, { title })}
                                onClick={() => open(gallery)}
                            >
                                {pictures.map((picture, pictureIndex) => (
                                    <img
                                        key={picture.src}
                                        src={media(picture.src)}
                                        width={picture.width}
                                        height={picture.height}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                        data-layer={pictureIndex}
                                    />
                                ))}
                            </button>
                            <p className={styles.momentTitle}>
                                <span>{String(index + 1).padStart(2, "0")}</span>
                                {title}
                            </p>
                        </motion.li>
                    );
                })}
            </ul>
        </Section>
    );
}
