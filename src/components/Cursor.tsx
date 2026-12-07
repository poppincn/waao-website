import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useFinePointer } from "../lib/hooks";
import styles from "./Cursor.module.css";

// 鼠标跟随：小点紧跟指针，圆环带弹性追随；悬停在带 data-cursor 的元素上时，圆环放大并显示提示字
export default function Cursor() {
    const fine = useFinePointer();
    const x = useMotionValue(-100);
    const y = useMotionValue(-100);
    const ringX = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
    const ringY = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
    const [label, setLabel] = useState<string | null>(null);
    const [hover, setHover] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!fine) return;
        // 提示字在移动时也重新判断：3D 画布内部换了悬停对象时只会改它的 data-cursor，不会触发 pointerover
        const move = (event: PointerEvent) => {
            x.set(event.clientX);
            y.set(event.clientY);
            setVisible(true);
            const target = event.target instanceof Element ? event.target : null;
            const labelled = target?.closest<HTMLElement>("[data-cursor]");
            setLabel(labelled?.dataset.cursor || null);
            setHover(!labelled && !!target?.closest("a, button, [role='button']"));
        };
        const leave = () => setVisible(false);
        window.addEventListener("pointermove", move, { passive: true });
        document.documentElement.addEventListener("pointerleave", leave);
        return () => {
            window.removeEventListener("pointermove", move);
            document.documentElement.removeEventListener("pointerleave", leave);
        };
    }, [fine, x, y]);

    if (!fine) return null;
    const size = label ? 96 : hover ? 56 : 34;

    return (
        <div className={styles.layer} aria-hidden="true" data-visible={visible}>
            <motion.div className={styles.ring} style={{ x: ringX, y: ringY }} data-label={!!label}>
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
            <motion.div className={styles.dot} style={{ x, y }} data-hidden={!!label} />
        </div>
    );
}
