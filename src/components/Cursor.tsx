import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useFinePointer } from "../lib/hooks";
import styles from "./Cursor.module.css";

// 鼠标跟随：小点紧跟指针，圆环带弹性追随；悬停在带 data-cursor 的元素上时，圆环放大并显示提示字，
// 这些区域的系统光标隐藏（见 global.css 的 html[data-custom-cursor]）。
// 首屏短片（data-cursor-kind="play"）不显示圆环和提示字，换成白色圆形、中间镂空三角形的播放图标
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
                    {/* 白色实心圆（36px），中间挖掉一个高 17px 的圆角三角形（evenodd），透出底下的视频；三角形重心对准圆心 */}
                    <path
                        fillRule="evenodd"
                        fill="currentColor"
                        d="M12 0 A12 12 0 1 1 12 24 A12 12 0 1 1 12 0 Z M10.46 7.33 L16.81 11.00 Q18.54 12.00 16.81 13.00 L10.46 16.67 Q8.73 17.67 8.73 15.67 L8.73 8.33 Q8.73 6.33 10.46 7.33 Z"
                    />
                </svg>
            </motion.div>
            <motion.div className={styles.dot} style={{ x, y }} data-hidden={!!label || play} />
        </div>
    );
}
