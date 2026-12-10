import { motion } from "motion/react";
import PhotoCards from "../components/PhotoCards";
import { RevealText } from "../components/Text";
import { educationActivities, partners, schools } from "../content/media";
import { format, useI18n } from "../i18n";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./Education.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

function Marquee() {
    const { t } = useI18n();
    // 内容复制一份接在后面，平移一半宽度后无缝衔接
    const items = [...partners, ...partners];
    return (
        <div className={styles.marquee}>
            <ul className={styles.track}>
                {items.map((picture, index) => (
                    <li key={index} aria-hidden={index >= partners.length ? "true" : undefined}>
                        <img
                            src={media(picture.src)}
                            width={picture.width}
                            height={picture.height}
                            alt={index < partners.length ? t.partners.names[index] : ""}
                            style={picture.scale ? { scale: String(picture.scale) } : undefined}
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

    return (
        <Section tone="light" className={styles.education} labelledBy="education-title">
            <header className={styles.head}>
                <Kicker index={8} code={t.education.code} label={t.education.label} />
                <RevealText id="education-title" className={`display ${styles.title}`} text={t.education.title} />
                <p className="lead">{t.education.lead}</p>
            </header>

            <ul className={styles.schools}>
                {t.education.schools.map((name, index) => (
                    <motion.li
                        key={name}
                        data-reveal
                        initial={{ opacity: 0, y: 32 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-10% 0px" }}
                        transition={{ delay: index * 0.1, duration: 0.9, ease }}
                    >
                        <img
                            src={media(schools[index].src)}
                            width={schools[index].width}
                            height={schools[index].height}
                            alt={format(t.education.logo, { name })}
                            loading="lazy"
                            decoding="async"
                        />
                        <span>{name}</span>
                    </motion.li>
                ))}
            </ul>

            <PhotoCards
                cards={t.education.activities.map((activity, index) => ({
                    ...activity,
                    pictures: educationActivities[index]
                }))}
            />

            <ol className={styles.benefits}>
                {t.education.benefits.map((benefit, index) => (
                    <motion.li
                        key={benefit.title}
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
                <Kicker index={9} code={t.partners.code} label={t.partners.label} />
                <RevealText as="h2" className={`display ${styles.partnersTitle}`} text={t.partners.title} />
                <Marquee />
            </div>
        </Section>
    );
}
