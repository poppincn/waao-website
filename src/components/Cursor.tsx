import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useFinePointer } from "../lib/hooks";
import styles from "./Cursor.module.css";

// 鼠标跟随：小点紧跟指针，圆环带弹性追随；悬停在带 data-cursor 的元素上时，圆环放大并显示提示字，
// 这些区域的系统光标隐藏（见 global.css 的 html[data-custom-cursor]）。
// 首屏短片（data-cursor-kind="play"）不显示圆和提示字，换成圆角、内部镂空的播放图标
export default function Cursor() {
    const fine = useFinePointer();
    const x = useMotionValue(-100);
    const y = useMotionValue(-100);
    const ringX = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
    const ringY = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
    const [play, setPlay] = useState(false);
    const [label, setLabel] = useState<string | null>(null);
    const [hover, setHover] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!fine) return;
        const root = document.documentElement;
        root.dataset.customCursor = "";

        // 提示字在移动时也重新判断：3D 画布内部换了悬停对象时只会改它的 data-cursor，不会触发 pointerover
        const move = (event: PointerEvent) => {
            x.set(event.clientX);
            y.set(event.clientY);
            setVisible(true);
            const target = event.target instanceof Element ? event.target : null;
            const labelled = target?.closest<HTMLElement>("[data-cursor]");
            const isPlay = labelled?.dataset.cursorKind === "play";
            setPlay(isPlay);
            setLabel(isPlay ? null : labelled?.dataset.cursor || null);
            setHover(!labelled && !!target?.closest("a, button, [role='button']"));
        };
        const leave = () => setVisible(false);
        window.addEventListener("pointermove", move, { passive: true });
        root.addEventListener("pointerleave", leave);
        return () => {
            window.removeEventListener("pointermove", move);
            root.removeEventListener("pointerleave", leave);
            delete root.dataset.customCursor;
        };
    }, [fine, x, y]);

    if (!fine) return null;
    const size = label ? 96 : hover ? 56 : 34;

    return (
        <div className={styles.layer} aria-hidden="true" data-visible={visible}>
            <motion.div className={styles.ring} style={{ x: ringX, y: ringY }} data-label={!!label} data-play={play}>
                <motion.div
                    className={styles.ringShape}
                    animate={{ width: size, height: size }}
                    transition={{ type: "spring", stiffness: 300, damping: 26 }}
                >
                    <AnimatePresence>
                        {label && (
                            <motion.span
                                key={label}
                                initial={{ opacity: 0, scale: 0.6 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.6 }}
                                transition={{ duration: 0.2 }}
                            >
                                {label}
                            </motion.span>
                        )}
                    </AnimatePresence>
                </motion.div>
            </motion.div>
            <motion.div className={styles.play} style={{ x: ringX, y: ringY }} data-active={play}>
                <svg viewBox="0 0 24 24">
                    {/* 等边三角形，三个角做圆角，重心在正中，图标看起来正对指针 */}
                    <path
                        d="M10.21 6.30 L17.83 10.70 Q20.08 12.00 17.83 13.30 L10.21 17.70 Q7.96 19.00 7.96 16.40 L7.96 7.60 Q7.96 5.00 10.21 6.30 Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={4}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
            </motion.div>
            <motion.div className={styles.dot} style={{ x, y }} data-hidden={!!label || play} />
        </div>
    );
}
