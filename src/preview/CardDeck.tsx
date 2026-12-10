import {
    animate,
    motion,
    useMotionTemplate,
    useMotionValue,
    useSpring,
    useTransform,
    type PanInfo
} from "motion/react";
import { useState } from "react";
import { useViewer } from "../components/viewer-context";
import { journeySteps } from "../content/media";
import { format, useI18n } from "../i18n";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import styles from "./CardDeck.module.css";
import { buzz, tiltX, tiltY, useTap } from "./sense";

interface CardProps {
    step: number;
    depth: number;
    total: number;
    onFling: () => void;
}

const spring = { type: "spring", stiffness: 300, damping: 30 } as const;

function Card({ step, depth, total, onFling }: CardProps) {
    const { t } = useI18n();
    const open = useViewer();
    const copy = t.journey.steps[step];
    const picture = journeySteps[step][0];
    const x = useMotionValue(0);
    const top = depth === 0;
    const dragRotate = useTransform(x, [-240, 240], [-14, 14]);
    // 只有最上面一张跟着手机倾斜，光泽也跟着走
    const tx = useSpring(tiltX, { stiffness: 140, damping: 18 });
    const ty = useSpring(tiltY, { stiffness: 140, damping: 18 });
    const rotateY = useTransform(tx, value => (top ? value * 10 : 0));
    const rotateX = useTransform(ty, value => (top ? value * -8 : 0));
    const glareX = useTransform(tx, [-1, 1], [10, 90]);
    const glareY = useTransform(ty, [-1, 1], [10, 90]);
    const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, #ffffff55, transparent 55%)`;

    const tap = useTap(() =>
        open(
            journeySteps[step].map((item, index) => ({
                kind: "image" as const,
                picture: item,
                alt: copy.images[index] ?? copy.title
            }))
        )
    );

    const onDragEnd = (_event: unknown, info: PanInfo) => {
        const far = Math.abs(info.offset.x) > 110 || Math.abs(info.velocity.x) > 520;
        if (!far) {
            void animate(x, 0, spring);
            return;
        }
        const direction = info.offset.x > 0 ? 1 : -1;
        buzz(14);
        // 先甩出去，再排到最底下，从侧面滑回牌堆后面
        void animate(x, direction * 520, { duration: 0.28, ease: [0.4, 0, 1, 1] }).then(() => {
            onFling();
            void animate(x, 0, { ...spring, delay: 0.05 });
        });
    };

    return (
        <motion.article
            className={styles.card}
            style={{ x, rotate: top ? dragRotate : undefined, rotateX, rotateY, zIndex: total - depth }}
            animate={{
                scale: 1 - depth * 0.05,
                y: depth * -16,
                rotate: top ? undefined : depth % 2 ? 3 : -3,
                opacity: depth > 2 ? 0.5 : 1
            }}
            transition={spring}
            drag={top ? "x" : false}
            dragElastic={0.9}
            dragMomentum={false}
            onDragEnd={onDragEnd}
            aria-hidden={!top}
        >
            <button
                type="button"
                className={styles.shot}
                tabIndex={top ? 0 : -1}
                aria-label={format(t.a11y.viewPhoto, { title: copy.title })}
                {...tap}
            >
                <img
                    src={media(picture.src)}
                    width={picture.width}
                    height={picture.height}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                />
            </button>
            <div className={styles.body}>
                <p className={styles.code}>
                    <b>{String(step + 1).padStart(2, "0")}</b> / {copy.code}
                </p>
                <h3>{copy.title}</h3>
                <p className={styles.text}>{copy.text}</p>
            </div>
            {top && <motion.span className={styles.glare} style={{ background: glare }} />}
        </motion.article>
    );
}

function Dots({ count, active }: { count: number; active: number }) {
    return (
        <span className={styles.dots} aria-hidden="true">
            {Array.from({ length: count }, (_, index) => (
                <i key={index} data-on={index === active} />
            ))}
        </span>
    );
}

// 业务路径：四张卡片叠成一摞，左右甩开最上面一张，它会排到最底下；最上面一张随手机倾斜
export default function CardDeck() {
    const { t } = useI18n();
    const steps = t.journey.steps;
    const [order, setOrder] = useState(() => steps.map((_, index) => index));
    const rotate = (by: 1 | -1) =>
        setOrder(current =>
            by === 1 ? [...current.slice(1), current[0]] : [current.at(-1)!, ...current.slice(0, -1)]
        );
    const top = order[0];

    return (
        <Section tone="light" className={styles.section} labelledBy="deck-title">
            <header className={styles.head}>
                <Kicker index={3} code={t.journey.code} label={t.journey.label} />
                <h2 id="deck-title" className={`display ${styles.title}`}>
                    {t.journey.title}
                </h2>
            </header>
            <div className={styles.deck}>
                {order.map((step, depth) => (
                    <Card key={step} step={step} depth={depth} total={order.length} onFling={() => rotate(1)} />
                ))}
            </div>
            <footer className={styles.foot}>
                <span className={styles.count}>
                    <b>{String(top + 1).padStart(2, "0")}</b> / {String(steps.length).padStart(2, "0")}
                </span>
                <Dots count={steps.length} active={top} />
                <span className={styles.hint}>{t.mobile.deckHint}</span>
                <span className={styles.arrows}>
                    <button type="button" aria-label={t.a11y.previous} onClick={() => rotate(-1)}>
                        ←
                    </button>
                    <button type="button" aria-label={t.a11y.next} onClick={() => rotate(1)}>
                        →
                    </button>
                </span>
            </footer>
        </Section>
    );
}
