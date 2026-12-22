import { motion, useInView } from "motion/react";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useBlock, useBlockNumber } from "../cms/block-context";
import Deck from "../components/Deck";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { format, useI18n } from "../i18n";
import { useNarrow } from "../lib/hooks";
import { photo } from "../lib/picture";
import { Kicker, Section } from "../lib/tone";
import { Variant } from "../lib/variant";
import styles from "./Mcn.module.css";

const ease = [0.16, 1, 0.3, 1] as const;
const spring = { type: "spring", stiffness: 260, damping: 26 } as const;
interface Pose {
    rotate: number;
    x: number;
    y: number;
}

// 账号主页截图像一手牌：先叠在一起，进入视口后散开（x 是卡片宽度的百分比），越靠外转得越多、压得越低
function fanOf(count: number): Pose[] {
    return Array.from({ length: count }, (_, index) => {
        const side = count > 1 ? (index / (count - 1)) * 2 - 1 : 0;
        const far = Math.abs(side);
        return {
            rotate: Math.round(side * 9),
            x: Math.round(Math.sign(side) * 8 * far ** 0.9),
            y: Math.round(28 * Math.max(0, (far - 1 / 3) * 1.5))
        };
    });
}

// 悬停（或用键盘选中）一张卡片时，它摆正上移，两侧的卡片整体往外让开，刚好不再和它重叠，
// 不靠提高层级去盖住邻卡。下面的尺寸都以卡片宽度为 1：
// 相邻卡片的中心距（宽度减去 Mcn.module.css 里两侧各 6.3% 的负边距）、半个卡片高度、让开后留出的空隙
const pitch = 0.874;
const halfHeight = 0.82;
const gap = 0.06;

// 旋转后的卡片在水平方向上从中心伸出多远
function reach(rotate: number) {
    const angle = (Math.abs(rotate) * Math.PI) / 180;
    return 0.5 * Math.cos(angle) + halfHeight * Math.sin(angle);
}

// 选中第 active 张时，第 index 张要平移多少（卡片宽度的百分比）：同一侧的卡片一起挪，保持彼此的叠放
function shift(fan: Pose[], active: number, index: number) {
    const side = Math.sign(index - active);
    if (!side) return 0;
    const neighbor = fan[active + side];
    const distance = pitch + (side * (neighbor.x - fan[active].x)) / 100;
    return side * Math.max(0, 0.5 + reach(neighbor.rotate) + gap - distance) * 100;
}

// 按卡片没有变换时的排布判断鼠标指着哪一张（offsetLeft 不受 transform 影响），卡片挪动时不会来回跳
function pointedCard(fan: Pose[], event: PointerEvent<HTMLUListElement>): number | null {
    const hand = event.currentTarget;
    const cards = [...hand.children] as HTMLElement[];
    const box = hand.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const { offsetTop: top, offsetHeight: height, offsetWidth: width } = cards[0];
    const centers = cards.map((card, index) => card.offsetLeft + width * (0.5 + fan[index].x / 100));
    if (y < top || y > top + height || x < centers[0] - width / 2 || x > centers[centers.length - 1] + width / 2)
        return null;
    return centers.findIndex((center, index) => index === centers.length - 1 || x < (center + centers[index + 1]) / 2);
}

// 电脑版：账号主页截图像一手牌，进入视口后散开，悬停的一张摆正上移
function McnHand() {
    const { accounts } = useBlock("mcn");
    const fan = useMemo(() => fanOf(accounts.length), [accounts.length]);
    const open = useViewer();
    const narrow = useNarrow();
    const hand = useRef<HTMLUListElement>(null);
    const shown = useInView(hand, { once: true, margin: "-15% 0px" });
    const [pointed, setPointed] = useState<number | null>(null);
    const [focused, setFocused] = useState<number | null>(null);
    // 入场散开结束前用错开的缓动，之后的挪动都用弹簧
    const [settled, setSettled] = useState(false);
    const active = narrow ? null : (pointed ?? focused);
    const gallery = accounts.map(({ image, title }) => ({
        kind: "image" as const,
        picture: image,
        alt: image.alt || title,
        caption: title
    }));

    return (
        <ul
            ref={hand}
            className={styles.hand}
            onPointerMove={event => {
                if (event.pointerType === "mouse") setPointed(pointedCard(fan, event));
            }}
            onPointerLeave={() => setPointed(null)}
        >
            {accounts.map(({ image, title }, index) => (
                <motion.li
                    key={index}
                    initial={{
                        rotate: 0,
                        x: narrow ? "0%" : `${((accounts.length - 1) / 2 - index) * 100}%`,
                        y: 80,
                        opacity: 0
                    }}
                    animate={
                        !shown
                            ? undefined
                            : narrow
                              ? { rotate: 0, x: "0%", y: 0, opacity: 1 }
                              : {
                                    rotate: active === index ? 0 : fan[index].rotate,
                                    x: `${fan[index].x + (active === null ? 0 : shift(fan, active, index))}%`,
                                    y: active === index ? -24 : fan[index].y,
                                    opacity: 1
                                }
                    }
                    transition={settled || active !== null ? spring : { delay: index * 0.08, duration: 1.1, ease }}
                    onAnimationComplete={shown && index === accounts.length - 1 ? () => setSettled(true) : undefined}
                >
                    <button
                        type="button"
                        data-cursor="play"
                        onClick={() => open(gallery, index)}
                        onFocus={event => setFocused(event.currentTarget.matches(":focus-visible") ? index : null)}
                        onBlur={() => setFocused(null)}
                    >
                        <img
                            {...photo(image, "(width < 820px) 45vw, 20vw")}
                            alt={image.alt || title}
                            loading="lazy"
                            decoding="async"
                        />
                    </button>
                </motion.li>
            ))}
        </ul>
    );
}

// 手机版：账号主页截图叠成翻牌卡片，左右甩开看下一个账号
function McnDeck() {
    const { t } = useI18n();
    const { accounts } = useBlock("mcn");
    const gallery = accounts.map(({ image, title }) => ({
        kind: "image" as const,
        picture: image,
        alt: image.alt || title,
        caption: title
    }));
    return (
        <Deck
            aspect="4 / 5"
            focus="50% 0%"
            cards={accounts.map(({ image, title }, index) => ({
                key: String(index),
                picture: image,
                label: format(t.a11y.viewPhoto, { title: title }),
                gallery: [gallery[index], ...gallery.filter((_, other) => other !== index)],
                body: <p className={styles.account}>{title}</p>
            }))}
        />
    );
}

export default function Mcn() {
    const block = useBlock("mcn");
    const number = useBlockNumber();

    return (
        <Section tone="light" className={styles.mcn} labelledBy="mcn-title">
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText id="mcn-title" className={`display ${styles.title}`} text={block.title} />
            </header>

            <Variant narrow={<McnDeck />} wide={<McnHand />} />

            {block.services.length > 0 && (
                <div className={styles.services}>
                    <p className={styles.servicesTitle}>{block.servicesTitle}</p>
                    {block.services.map((group, groupIndex) => (
                        <ul key={groupIndex} className={styles.chips}>
                            <li className={styles.chipIndex}>{String(groupIndex + 1).padStart(2, "0")}</li>
                            {group.items.map((item, index) => (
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
            )}

            <div className={styles.goal}>
                <p className={styles.goalLabel}>{block.goalLabel}</p>
                <p className={styles.goalText}>
                    {block.goalBefore}
                    <mark>
                        {block.goalHighlight}
                        <motion.span
                            aria-hidden="true"
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true, margin: "-20% 0px" }}
                            transition={{ delay: 0.3, duration: 1.2, ease }}
                        />
                    </mark>
                    {block.goalAfter}
                </p>
            </div>
        </Section>
    );
}
