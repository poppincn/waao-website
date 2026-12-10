import {
    animate,
    motion,
    useMotionTemplate,
    useMotionValue,
    useSpring,
    useTransform,
    type PanInfo
} from "motion/react";
import { useState, type ReactNode } from "react";
import type { Picture } from "../content/media";
import { useI18n } from "../i18n";
import { media } from "../lib/media";
import { buzz, tiltX, tiltY, useTap } from "../lib/sense";
import styles from "./Deck.module.css";
import { useViewer, type ViewerItem } from "./viewer-context";

export interface DeckCard {
    key: string;
    picture: Picture;
    // 图片按钮的读屏说明
    label: string;
    // 点按图片时打开的图组
    gallery: ViewerItem[];
    // 图片下方的文字，没有就只显示图片
    body?: ReactNode;
    // 小截图完整显示、四周留白，不裁切
    contain?: boolean;
}

interface CardProps {
    card: DeckCard;
    depth: number;
    total: number;
    onFling: () => void;
}

const spring = { type: "spring", stiffness: 300, damping: 30 } as const;

function Card({ card, depth, total, onFling }: CardProps) {
    const open = useViewer();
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
    const tap = useTap(() => open(card.gallery));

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
            initial={false}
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
                data-contain={card.contain || undefined}
                tabIndex={top ? 0 : -1}
                aria-label={card.label}
                {...tap}
            >
                <img
                    src={media(card.picture.src)}
                    width={card.picture.width}
                    height={card.picture.height}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                />
            </button>
            {card.body && <div className={styles.body}>{card.body}</div>}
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

/**
 * 翻牌卡片：一组卡片叠成一摞，左右甩开最上面一张，它会排到最底下；最上面一张随手机倾斜，点按看大图。
 * aspect 是图片框的宽高比（如 "4 / 3"），图片按 cover 裁切，focus 决定裁切时对齐哪里
 */
export default function Deck({
    cards,
    aspect = "4 / 3",
    focus = "50% 50%"
}: {
    cards: DeckCard[];
    aspect?: string;
    focus?: string;
}) {
    const { t } = useI18n();
    const [order, setOrder] = useState(() => cards.map((_, index) => index));
    const rotate = (by: 1 | -1) =>
        setOrder(current =>
            by === 1 ? [...current.slice(1), current[0]] : [current.at(-1)!, ...current.slice(0, -1)]
        );
    const top = order[0];

    return (
        <div className={styles.wrap} style={{ ["--aspect" as string]: aspect, ["--focus" as string]: focus }}>
            <div className={styles.deck}>
                {order.map((index, depth) => (
                    <Card
                        key={cards[index].key}
                        card={cards[index]}
                        depth={depth}
                        total={order.length}
                        onFling={() => rotate(1)}
                    />
                ))}
            </div>
            <div className={styles.foot}>
                <span className={styles.count}>
                    <b>{String(top + 1).padStart(2, "0")}</b> / {String(cards.length).padStart(2, "0")}
                </span>
                <Dots count={cards.length} active={top} />
                <span className={styles.hint}>{t.mobile.deckHint}</span>
                <span className={styles.arrows}>
                    <button type="button" aria-label={t.a11y.previous} onClick={() => rotate(-1)}>
                        ←
                    </button>
                    <button type="button" aria-label={t.a11y.next} onClick={() => rotate(1)}>
                        →
                    </button>
                </span>
            </div>
        </div>
    );
}
