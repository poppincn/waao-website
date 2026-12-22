import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type CSSProperties, type ElementType } from "react";
import { tokenize } from "../lib/tokenize";

interface RevealTextProps {
    text: string;
    as?: ElementType;
    className?: string;
    id?: string;
    delay?: number;
    stagger?: number;
}

// 标题入场：每个字（词）从下方遮罩里升起。系统开启「减少动态效果」时由 MotionConfig 直接跳到终态。
// 页面的大标题一打开就在眼前，用样式表里的动画（global.css 的 .reveal-opening），不等脚本下载完才看得到
export function RevealText({ text, as: Tag = "h2", className, id, delay = 0, stagger = 0.03 }: RevealTextProps) {
    const tokens = tokenize(text);
    if (Tag === "h1")
        return (
            <Tag className={className} id={id}>
                <span className="sr-only sr-line">{text}</span>
                <span className="reveal-opening" aria-hidden="true">
                    {tokens.map((token, index) => (
                        <span key={index} className="reveal-mask">
                            <span className="reveal-piece" style={{ "--order": index } as CSSProperties}>
                                {token}
                            </span>
                        </span>
                    ))}
                </span>
            </Tag>
        );
    return (
        <Tag className={className} id={id}>
            <span className="sr-only sr-line">{text}</span>
            <motion.span
                aria-hidden="true"
                initial="hidden"
                whileInView="shown"
                viewport={{ once: true, margin: "0px 0px -12% 0px" }}
                transition={{ staggerChildren: stagger, delayChildren: delay }}
                style={{ display: "block" }}
            >
                {tokens.map((token, index) => (
                    <span key={index} className="reveal-mask">
                        <motion.span
                            className="reveal-piece"
                            data-reveal
                            variants={{
                                hidden: { y: "110%", rotate: 4 },
                                shown: { y: "0%", rotate: 0, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } }
                            }}
                        >
                            {token}
                        </motion.span>
                    </span>
                ))}
            </motion.span>
        </Tag>
    );
}

interface ScrubTextProps {
    text: string;
    as?: ElementType;
    className?: string;
    id?: string;
}

function ScrubPiece({
    token,
    index,
    count,
    progress
}: {
    token: string;
    index: number;
    count: number;
    progress: MotionValue<number>;
}) {
    const start = index / count;
    const opacity = useTransform(progress, [start, Math.min(1, start + 2 / count)], [0.16, 1]);
    return <motion.span style={{ opacity }}>{token}</motion.span>;
}

// 长句随滚动逐字点亮。没有脚本、或系统开启「减少动态效果」时直接全亮（global.css 的 .scrub）
export function ScrubText({ text, as: Tag = "h2", className, id }: ScrubTextProps) {
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
    const tokens = tokenize(text);
    return (
        <Tag ref={ref} className={className} id={id}>
            <span className="sr-only sr-line">{text}</span>
            <span className="scrub" aria-hidden="true">
                {tokens.map((token, index) => (
                    <ScrubPiece
                        key={index}
                        token={token}
                        index={index}
                        count={tokens.length}
                        progress={scrollYProgress}
                    />
                ))}
            </span>
        </Tag>
    );
}
