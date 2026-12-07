import { motion } from "motion/react";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { mcnAccounts } from "../content/media";
import { useI18n } from "../i18n";
import { useNarrow } from "../lib/hooks";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./Mcn.module.css";

const ease = [0.16, 1, 0.3, 1] as const;
// 四张账号主页截图像一手牌：先叠在一起，进入视口后散开
const fan = [
    { rotate: -9, x: "-8%", y: 28 },
    { rotate: -3, x: "-3%", y: 0 },
    { rotate: 3, x: "3%", y: 0 },
    { rotate: 9, x: "8%", y: 28 }
];

export default function Mcn() {
    const { t } = useI18n();
    const open = useViewer();
    const narrow = useNarrow();
    const gallery = mcnAccounts.map((picture, index) => ({
        kind: "image" as const,
        picture,
        alt: t.mcn.accounts[index],
        caption: t.mcn.accounts[index]
    }));

    return (
        <Section tone="light" className={styles.mcn} labelledBy="mcn-title">
            <header className={styles.head}>
                <Kicker index={6} code={t.mcn.code} label={t.mcn.label} />
                <RevealText id="mcn-title" className={`display ${styles.title}`} text={t.mcn.title} />
            </header>

            <motion.ul
                className={styles.hand}
                initial="stacked"
                whileInView="spread"
                viewport={{ once: true, margin: "-15% 0px" }}
            >
                {mcnAccounts.map((picture, index) => (
                    <motion.li
                        key={picture.src}
                        variants={{
                            stacked: { rotate: 0, x: narrow ? 0 : `${(1.5 - index) * 100}%`, y: 80, opacity: 0 },
                            spread: {
                                ...(narrow ? { rotate: 0, x: 0, y: 0 } : fan[index]),
                                opacity: 1,
                                transition: { delay: index * 0.08, duration: 1.1, ease }
                            }
                        }}
                        whileHover={{
                            y: -24,
                            rotate: 0,
                            zIndex: 5,
                            transition: { type: "spring", stiffness: 260, damping: 22 }
                        }}
                    >
                        <button type="button" data-cursor={t.cursor.view} onClick={() => open(gallery, index)}>
                            <img
                                src={media(picture.src)}
                                width={picture.width}
                                height={picture.height}
                                alt={t.mcn.accounts[index]}
                                loading="lazy"
                                decoding="async"
                            />
                        </button>
                    </motion.li>
                ))}
            </motion.ul>

            <div className={styles.services}>
                <p className={styles.servicesTitle}>{t.mcn.servicesTitle}</p>
                {t.mcn.services.map((group, groupIndex) => (
                    <ul key={groupIndex} className={styles.chips}>
                        <li className={styles.chipIndex}>{String(groupIndex + 1).padStart(2, "0")}</li>
                        {group.map((item, index) => (
                            <motion.li
                                key={item}
                                data-reveal
                                initial={{ opacity: 0, scale: 0.8 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.06, duration: 0.6, ease }}
                            >
                                {item}
                            </motion.li>
                        ))}
                    </ul>
                ))}
            </div>

            <div className={styles.goal}>
                <p className={styles.goalLabel}>{t.mcn.goalLabel}</p>
                <p className={styles.goalText}>
                    {t.mcn.goalBefore}
                    <mark>
                        {t.mcn.goalHighlight}
                        <motion.span
                            aria-hidden="true"
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true, margin: "-20% 0px" }}
                            transition={{ delay: 0.3, duration: 1.2, ease }}
                        />
                    </mark>
                    {t.mcn.goalAfter}
                </p>
            </div>
        </Section>
    );
}
