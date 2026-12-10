import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import styles from "./TouchGlow.module.css";

interface Ripple {
    id: number;
    x: number;
    y: number;
}

// 手指按住屏幕时，一团朱红光晕跟着手指走；落指处荡开一圈涟漪。只在触屏上出现，不拦截任何操作
export default function TouchGlow() {
    const x = useMotionValue(-400);
    const y = useMotionValue(-400);
    const smoothX = useSpring(x, { stiffness: 500, damping: 40 });
    const smoothY = useSpring(y, { stiffness: 500, damping: 40 });
    const [down, setDown] = useState(false);
    const [ripples, setRipples] = useState<Ripple[]>([]);

    useEffect(() => {
        let next = 0;
        const onDown = (event: PointerEvent) => {
            if (event.pointerType !== "touch") return;
            x.jump(event.clientX);
            y.jump(event.clientY);
            smoothX.jump(event.clientX);
            smoothY.jump(event.clientY);
            setDown(true);
            const ripple = { id: next++, x: event.clientX, y: event.clientY };
            setRipples(list => [...list.slice(-2), ripple]);
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== "touch") return;
            x.set(event.clientX);
            y.set(event.clientY);
        };
        const onUp = (event: PointerEvent) => {
            if (event.pointerType === "touch") setDown(false);
        };
        // 页面滚动时浏览器会取消指针事件，光晕随之淡出；用 touchmove 补上滚动中的位置
        const onTouchMove = (event: TouchEvent) => {
            const touch = event.touches[0];
            if (!touch) return;
            x.set(touch.clientX);
            y.set(touch.clientY);
        };
        const onTouchEnd = () => setDown(false);
        window.addEventListener("pointerdown", onDown, { passive: true });
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("pointerup", onUp, { passive: true });
        window.addEventListener("touchmove", onTouchMove, { passive: true });
        window.addEventListener("touchend", onTouchEnd, { passive: true });
        window.addEventListener("touchcancel", onTouchEnd, { passive: true });
        return () => {
            window.removeEventListener("pointerdown", onDown);
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("touchmove", onTouchMove);
            window.removeEventListener("touchend", onTouchEnd);
            window.removeEventListener("touchcancel", onTouchEnd);
        };
    }, [x, y, smoothX, smoothY]);

    return (
        <div className={styles.layer} aria-hidden="true">
            <motion.span
                className={styles.glow}
                style={{ x: smoothX, y: smoothY }}
                animate={{ opacity: down ? 1 : 0, scale: down ? 1 : 0.6 }}
                transition={{ duration: down ? 0.25 : 0.6, ease: [0.16, 1, 0.3, 1] }}
            />
            <AnimatePresence>
                {ripples.map(ripple => (
                    <motion.span
                        key={ripple.id}
                        className={styles.ripple}
                        style={{ left: ripple.x, top: ripple.y }}
                        initial={{ scale: 0.2, opacity: 0.7 }}
                        animate={{ scale: 1, opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                        onAnimationComplete={() => setRipples(list => list.filter(item => item.id !== ripple.id))}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
}
