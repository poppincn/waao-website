import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { ScrubText } from "../components/Text";
import { studio } from "../content/brand";
import { platformWorkflow } from "../content/media";
import { useI18n } from "../i18n";
import { useNarrow } from "../lib/hooks";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./Platform.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

export default function Platform() {
    const { t } = useI18n();
    const screens = useRef<HTMLDivElement>(null);
    const narrow = useNarrow();
    const { scrollYProgress } = useScroll({ target: screens, offset: ["start end", "end start"] });
    // 手机上两张截图上下排开，不做错位视差，免得互相压住
    const backY = useTransform(scrollYProgress, [0, 1], narrow ? [0, 0] : [80, -80]);
    const frontY = useTransform(scrollYProgress, [0, 1], narrow ? [0, 0] : [160, -120]);

    return (
        <Section id="platform" tone="light" className={styles.platform} labelledBy="platform-title">
            <Kicker index={1} code={t.platform.code} label={t.platform.label} />
            <ScrubText id="platform-title" className={`display ${styles.statement}`} text={t.platform.title} />

            <div className={styles.grid}>
                <motion.p
                    className={styles.body}
                    data-reveal
                    initial={{ opacity: 0, y: 32 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-10% 0px" }}
                    transition={{ duration: 0.9, ease }}
                >
                    {t.platform.body}
                </motion.p>
                <ol className={styles.facts}>
                    {t.platform.facts.map((fact, index) => (
                        <motion.li
                            key={fact.title}
                            data-reveal
                            initial={{ opacity: 0, y: 32 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-10% 0px" }}
                            transition={{ delay: index * 0.08, duration: 0.9, ease }}
                        >
                            <span className={styles.factIndex}>{String(index + 1).padStart(2, "0")}</span>
                            <strong>{fact.title}</strong>
                            <span>{fact.text}</span>
                        </motion.li>
                    ))}
                </ol>
            </div>

            <ol className={styles.pillars}>
                {t.platform.pillars.map((pillar, index) => {
                    const row = (
                        <>
                            <span>{String(index + 1).padStart(2, "0")}</span>
                            <strong>
                                {pillar}
                                {index === 0 && <small className={styles.product}>{studio.name}</small>}
                            </strong>
                            <i aria-hidden="true">↗</i>
                        </>
                    );
                    return (
                        <motion.li
                            key={pillar}
                            data-reveal
                            initial={{ opacity: 0, x: -48 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, margin: "-8% 0px" }}
                            transition={{ delay: index * 0.1, duration: 1, ease }}
                        >
                            {/* 第一栏「AI 工具平台」就是 Waao Studio，链到它的官网 */}
                            {index === 0 ? (
                                <a
                                    className={styles.pillar}
                                    href={studio.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {row}
                                </a>
                            ) : (
                                <div className={styles.pillar}>{row}</div>
                            )}
                        </motion.li>
                    );
                })}
            </ol>

            <div ref={screens} className={styles.screens}>
                {platformWorkflow.map((picture, index) => (
                    <motion.figure
                        key={picture.src}
                        className={styles.window}
                        style={{ y: index === 0 ? backY : frontY }}
                    >
                        <span className={styles.chrome} aria-hidden="true">
                            <i />
                            <i />
                            <i />
                        </span>
                        <img
                            src={media(picture.src)}
                            width={picture.width}
                            height={picture.height}
                            alt={t.platform.workflow[index]}
                            loading="lazy"
                            decoding="async"
                        />
                        <figcaption>{t.platform.workflow[index]}</figcaption>
                    </motion.figure>
                ))}
            </div>
        </Section>
    );
}
