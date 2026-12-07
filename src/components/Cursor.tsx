import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useFinePointer } from "../lib/hooks";
import styles from "./Cursor.module.css";

// 自定义光标，鼠标设备上整站的系统光标隐藏（见 global.css 的 html[data-custom-cursor]）：
// - 平时：红色小点紧跟指针，圆环带弹性追随；圆环与背景反色（黑底白、白底黑），链接与按钮上放大
// - data-cursor="play"（首屏短片、可看大图的图片）：白色圆、中间镂空三角形的播放图标
// - data-cursor="其他文字"（3D 海报环空白处的「拖动」）：圆环放大成实心提示圆，显示这段文字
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

        // 提示在移动时也重新判断：3D 画布内部换了悬停对象时只会改它的 data-cursor，不会触发 pointerover
        const move = (event: PointerEvent) => {
            x.set(event.clientX);
            y.set(event.clientY);
            const target = event.target instanceof Element ? event.target : null;
            // 弹窗在浏览器顶层、盖住了自定义光标，指针在弹窗里时收起自定义光标，用系统光标
            if (target?.closest("dialog")) {
                setVisible(false);
                return;
            }
            setVisible(true);
            const cursor = target?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor || null;
            setPlay(cursor === "play");
            setLabel(cursor === "play" ? null : cursor);
            setHover(!cursor && !!target?.closest("a, button, [role='button']"));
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

    // 三个部件各自固定定位，不包在同一个容器里：圆环的反色（mix-blend-mode）要直接和页面混合
    return (
        <>
            <motion.div
                className={styles.ring}
                style={{ x: ringX, y: ringY }}
                data-visible={visible && !play}
                data-label={!!label}
                data-play={play}
                aria-hidden="true"
            >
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
            <motion.div
                className={styles.play}
                style={{ x: ringX, y: ringY }}
                data-visible={visible && play}
                aria-hidden="true"
            >
                <svg viewBox="0 0 24 24">
                    {/* 白色实心圆（32px），中间挖掉一个高 16px 的圆角三角形（evenodd），透出底下的内容；三角形重心对准圆心 */}
                    <path
                        fillRule="evenodd"
                        fill="currentColor"
                        d="M12 0 A12 12 0 1 1 12 24 A12 12 0 1 1 12 0 Z M10.35 7.05 L17.11 10.95 Q18.93 12.00 17.11 13.05 L10.35 16.95 Q8.54 18.00 8.54 15.90 L8.54 8.10 Q8.54 6.00 10.35 7.05 Z"
                    />
                </svg>
            </motion.div>
            <motion.div
                className={styles.dot}
                style={{ x, y }}
                data-visible={visible && !label && !play}
                aria-hidden="true"
            />
        </>
    );
}
