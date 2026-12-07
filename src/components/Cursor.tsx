import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { useFinePointer } from "../lib/hooks";
import styles from "./Cursor.module.css";

// 播放图标（data-cursor-kind="play"，首屏短片）：只描边、内部镂空的三角形，不显示圆和提示字。
// 移动时出现，移得越快越大；停下后回到最小尺寸，保留一会儿再缩没。尺寸是相对 playSize 的倍数
const playSize = 72;
const speedMotion = {
    minScale: 0.6,
    maxScale: 1.8,
    // 速度（px/s）按平方根映射到 min–max：慢速时变化明显，快速时不至于过大
    fastSpeed: 3000,
    // 速度的平滑时间常数（ms）：猛地甩一下只留下很小的尖峰
    speedTau: 220,
    // 这么久没有新的指针移动就算停下，速度开始回落
    settleDelay: 120,
    // 停下后保留这么久再隐藏
    restDelay: 1000,
    // 每秒最多变化多少倍：出现与隐藏（0 ↔ 最小尺寸）快一些，随速度放大缩小慢一些
    appearRate: 2.4,
    growRate: 0.9,
    shrinkRate: 1.1
};

const scaleForSpeed = (speed: number) => {
    const { minScale, maxScale, fastSpeed } = speedMotion;
    return minScale + (maxScale - minScale) * Math.sqrt(Math.min(speed, fastSpeed) / fastSpeed);
};

// 鼠标跟随：小点紧跟指针，圆环带弹性追随；悬停在带 data-cursor 的元素上时，圆环放大并显示提示字，
// 这些区域的系统光标隐藏（见 global.css 的 html[data-custom-cursor]）
export default function Cursor() {
    const fine = useFinePointer();
    const reduce = useReducedMotion();
    const x = useMotionValue(-100);
    const y = useMotionValue(-100);
    const ringX = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
    const ringY = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
    // 限速后的目标尺寸再经过一层弹簧，起止都更柔和
    const scaleTarget = useMotionValue(1);
    const scale = useSpring(scaleTarget, { stiffness: 160, damping: 28 });
    // 图标按实际像素尺寸重绘（而不是整体缩放），描边始终保持 2.5px
    const playIconSize = useTransform(scale, value => Math.max(0, value) * playSize);
    const [play, setPlay] = useState(false);
    const [label, setLabel] = useState<string | null>(null);
    const [hover, setHover] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!fine) return;
        const root = document.documentElement;
        root.dataset.customCursor = "";

        const { minScale, speedTau, settleDelay, restDelay, appearRate, growRate, shrinkRate } = speedMotion;
        let bySpeed = false;
        let last: { x: number; y: number; t: number } | null = null;
        let speed = 0;
        let current = 1;
        let frame = 0;
        let lastFrame = 0;

        // 每帧把尺寸往目标推一小步，每秒的变化量有上限
        const tick = (now: number) => {
            if (!bySpeed) {
                frame = 0;
                return;
            }
            const seconds = Math.min((now - lastFrame) / 1000, 0.05);
            lastFrame = now;
            const idle = last ? now - last.t : Infinity;
            if (idle > settleDelay) speed *= Math.exp(-(seconds * 1000) / speedTau);
            const desired = idle > restDelay ? 0 : scaleForSpeed(speed);
            const below = Math.min(current, desired) < minScale;
            const rate = below ? appearRate : desired > current ? growRate : shrinkRate;
            const step = rate * seconds;
            current += Math.max(-step, Math.min(step, desired - current));
            scaleTarget.set(current);
            // 已经缩没、且没有新的移动时停下，不空转
            frame = desired === 0 && current === 0 ? 0 : requestAnimationFrame(tick);
        };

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

            // 速度按时间做指数平滑（与事件频率无关），单次事件的尖峰被压平
            const now = performance.now();
            if (last) {
                const elapsed = Math.max(now - last.t, 1);
                const instant = (Math.hypot(event.clientX - last.x, event.clientY - last.y) / elapsed) * 1000;
                speed += (instant - speed) * (1 - Math.exp(-elapsed / speedTau));
            }
            last = { x: event.clientX, y: event.clientY, t: now };

            const wasBySpeed = bySpeed;
            // 开启「减少动态效果」时播放图标保持固定大小
            bySpeed = !reduce && isPlay;
            if (bySpeed) {
                // 刚移进首屏短片时从 0 开始出现（直接跳到 0，不从原尺寸缩下来）
                if (!wasBySpeed) {
                    current = 0;
                    scaleTarget.jump(0);
                    scale.jump(0);
                }
                if (!frame) {
                    lastFrame = now;
                    frame = requestAnimationFrame(tick);
                }
            } else {
                cancelAnimationFrame(frame);
                frame = 0;
                current = 1;
                scaleTarget.set(1);
            }
        };
        const leave = () => setVisible(false);
        window.addEventListener("pointermove", move, { passive: true });
        root.addEventListener("pointerleave", leave);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("pointermove", move);
            root.removeEventListener("pointerleave", leave);
            delete root.dataset.customCursor;
        };
    }, [fine, reduce, x, y, scaleTarget, scale]);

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
                <motion.svg viewBox="0 0 24 24" style={{ width: playIconSize, height: playIconSize }}>
                    {/* 三角形的重心放在中心，图标看起来正对指针 */}
                    <path
                        d="M7.96 5 L7.96 19 L20.08 12 Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                    />
                </motion.svg>
            </motion.div>
            <motion.div className={styles.dot} style={{ x, y }} data-hidden={!!label || play} />
        </div>
    );
}
