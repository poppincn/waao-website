import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useFinePointer } from "../lib/hooks";
import styles from "./Cursor.module.css";

// 「随速度」模式（data-cursor-motion="speed"，首屏短片）：静止时圆缩没，移动时出现，移得越快圆越大。
// 速度单位 px/s；低于门槛视为静止，再往上按平方根映射到 0.55–1.8 倍，慢速时变化明显、快速时不至于过大
const restSpeed = 15;
const fastSpeed = 3000;
const scaleForSpeed = (speed: number) =>
    speed < restSpeed ? 0 : 0.55 + 1.25 * Math.sqrt(Math.min(speed, fastSpeed) / fastSpeed);
// 这么久没有新的指针移动就认为停下了
const restDelay = 90;

// 鼠标跟随：小点紧跟指针，圆环带弹性追随；悬停在带 data-cursor 的元素上时，圆环放大并显示提示字，
// 这些区域的系统光标隐藏（见 global.css 的 html[data-custom-cursor]）
export default function Cursor() {
    const fine = useFinePointer();
    const reduce = useReducedMotion();
    const x = useMotionValue(-100);
    const y = useMotionValue(-100);
    const ringX = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
    const ringY = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
    const scaleTarget = useMotionValue(1);
    const scale = useSpring(scaleTarget, { stiffness: 420, damping: 34 });
    const [label, setLabel] = useState<string | null>(null);
    const [hover, setHover] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!fine) return;
        const root = document.documentElement;
        root.dataset.customCursor = "";

        let last: { x: number; y: number; t: number } | null = null;
        let speed = 0;
        let rest: number | undefined;

        // 提示字在移动时也重新判断：3D 画布内部换了悬停对象时只会改它的 data-cursor，不会触发 pointerover
        const move = (event: PointerEvent) => {
            x.set(event.clientX);
            y.set(event.clientY);
            setVisible(true);
            const target = event.target instanceof Element ? event.target : null;
            const labelled = target?.closest<HTMLElement>("[data-cursor]");
            setLabel(labelled?.dataset.cursor || null);
            setHover(!labelled && !!target?.closest("a, button, [role='button']"));

            // 瞬时速度做指数平滑，去掉单个事件的抖动
            if (last) {
                const elapsed = Math.max(event.timeStamp - last.t, 1);
                const instant = (Math.hypot(event.clientX - last.x, event.clientY - last.y) / elapsed) * 1000;
                speed = speed * 0.7 + instant * 0.3;
            }
            last = { x: event.clientX, y: event.clientY, t: event.timeStamp };

            window.clearTimeout(rest);
            const bySpeed = !reduce && labelled?.dataset.cursorMotion === "speed";
            scaleTarget.set(bySpeed ? scaleForSpeed(speed) : 1);
            if (bySpeed) {
                rest = window.setTimeout(() => {
                    speed = 0;
                    scaleTarget.set(0);
                }, restDelay);
            }
        };
        const leave = () => setVisible(false);
        window.addEventListener("pointermove", move, { passive: true });
        root.addEventListener("pointerleave", leave);
        return () => {
            window.clearTimeout(rest);
            window.removeEventListener("pointermove", move);
            root.removeEventListener("pointerleave", leave);
            delete root.dataset.customCursor;
        };
    }, [fine, reduce, x, y, scaleTarget]);

    if (!fine) return null;
    const size = label ? 96 : hover ? 56 : 34;

    return (
        <div className={styles.layer} aria-hidden="true" data-visible={visible}>
            <motion.div className={styles.ring} style={{ x: ringX, y: ringY }} data-label={!!label}>
                <motion.div
                    className={styles.ringShape}
                    style={{ scale }}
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
