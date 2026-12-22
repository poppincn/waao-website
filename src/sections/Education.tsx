import { motion } from "motion/react";
import { useBlock, useBlockNumber } from "../cms/block-context";
import PhotoCards from "../components/PhotoCards";
import { RevealText } from "../components/Text";
import { format, useI18n } from "../i18n";
import { Kicker, Section } from "../lib/tone";
import styles from "./Education.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

function Marquee() {
    const { partners } = useBlock("education");
    // 内容复制一份接在后面，平移一半宽度后无缝衔接
    const items = [...partners, ...partners];
    return (
        <div className={styles.marquee}>
            <ul className={styles.track}>
                {items.map(({ name, image, scale }, index) => (
                    <li key={index} aria-hidden={index >= partners.length ? "true" : undefined}>
                        <img
                            src={image.src}
                            width={image.width}
                            height={image.height}
                            alt={index < partners.length ? name : ""}
                            style={scale === 1 ? undefined : { scale: String(scale) }}
                            loading="lazy"
                            decoding="async"
                        />
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function Education() {
    const { t } = useI18n();
    const block = useBlock("education");
    const number = useBlockNumber();

    return (
        <Section tone="light" className={styles.education} labelledBy="education-title">
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText id="education-title" className={`display ${styles.title}`} text={block.title} />
                <p className="lead">{block.lead}</p>
            </header>

            <ul className={styles.schools}>
                {block.schools.map(({ name, image }, index) => (
                    <motion.li
                        key={index}
                        data-reveal
                        initial={{ opacity: 0, y: 32 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-10% 0px" }}
                        transition={{ delay: index * 0.1, duration: 0.9, ease }}
                    >
                        <img
                            src={image.src}
                            width={image.width}
                            height={image.height}
                            alt={format(t.education.logo, { name })}
                            loading="lazy"
                            decoding="async"
                        />
                        <span>{name}</span>
                    </motion.li>
                ))}
            </ul>

            <PhotoCards cards={block.activities} />

            <ol className={styles.benefits}>
                {block.benefits.map((benefit, index) => (
                    <motion.li
                        key={index}
                        data-reveal
                        initial={{ opacity: 0, y: 32 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-10% 0px" }}
                        transition={{ delay: index * 0.1, duration: 0.9, ease }}
                    >
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <h3>{benefit.title}</h3>
                        <p>{benefit.text}</p>
                    </motion.li>
                ))}
            </ol>

            <div className={styles.partners}>
                <Kicker index={number + 1} code={block.partnersCode} label={block.partnersLabel} />
                <RevealText as="h2" className={`display ${styles.partnersTitle}`} text={block.partnersTitle} />
                <Marquee />
            </div>
        </Section>
    );
}
