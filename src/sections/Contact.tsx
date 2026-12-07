import { motion, useSpring } from "motion/react";
import { useState, type PointerEvent, type ReactNode } from "react";
import wecomQr from "virtual:wecom-qr";
import { RevealText } from "../components/Text";
import { contact } from "../content/brand";
import { useI18n } from "../i18n";
import { useFinePointer } from "../lib/hooks";
import { Kicker, Section } from "../lib/tone";
import styles from "./Contact.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

// 磁吸按钮：指针靠近时按钮朝指针方向被吸过去一点
function Magnetic({ children }: { children: ReactNode }) {
    const fine = useFinePointer();
    const x = useSpring(0, { stiffness: 200, damping: 16 });
    const y = useSpring(0, { stiffness: 200, damping: 16 });
    const move = (event: PointerEvent<HTMLDivElement>) => {
        if (!fine) return;
        const box = event.currentTarget.getBoundingClientRect();
        x.set((event.clientX - box.left - box.width / 2) * 0.35);
        y.set((event.clientY - box.top - box.height / 2) * 0.35);
    };
    const reset = () => {
        x.set(0);
        y.set(0);
    };
    return (
        <motion.div className={styles.magnetic} style={{ x, y }} onPointerMove={move} onPointerLeave={reset}>
            {children}
        </motion.div>
    );
}

function CopyEmail() {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(contact.email);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // 剪贴板不可用时什么也不做，邮箱本身可以直接选中复制
        }
    };
    return (
        <button type="button" className={styles.copy} onClick={copy} aria-live="polite">
            {copied ? t.contact.copied : t.contact.copy}
        </button>
    );
}

export default function Contact() {
    const { t } = useI18n();

    return (
        <Section id="contact" tone="dark" className={styles.contact} labelledBy="contact-title">
            <Kicker index={10} code={t.contact.code} label={t.contact.label} />
            <RevealText
                id="contact-title"
                className={`display ${styles.title}`}
                text={t.contact.title}
                stagger={0.025}
            />

            <ul className={styles.services}>
                {t.contact.services.map((service, index) => (
                    <motion.li
                        key={service}
                        data-reveal
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.07, duration: 0.7, ease }}
                    >
                        {service}
                    </motion.li>
                ))}
            </ul>

            <div className={styles.card}>
                <dl className={styles.details}>
                    <div className={styles.company}>
                        <dd>{t.contact.company}</dd>
                    </div>
                    <div>
                        <dt>{t.contact.personLabel}</dt>
                        <dd>
                            {t.contact.person}
                            <small>{t.contact.role}</small>
                        </dd>
                    </div>
                    <div>
                        <dt>{t.contact.emailLabel}</dt>
                        <dd className={styles.email}>
                            <a href={`mailto:${contact.email}`}>{contact.email}</a>
                            <CopyEmail />
                        </dd>
                    </div>
                </dl>
                <div className={styles.wecom}>
                    <figure className={styles.qr}>
                        <div role="img" aria-label={t.contact.wecomQr} dangerouslySetInnerHTML={{ __html: wecomQr }} />
                        <figcaption>{t.contact.wecomHint}</figcaption>
                    </figure>
                    <Magnetic>
                        <a
                            className={`pill ${styles.cta}`}
                            href={contact.wecom}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {t.contact.wecomCta}
                            <span aria-hidden="true">↗</span>
                        </a>
                    </Magnetic>
                </div>
            </div>
        </Section>
    );
}
