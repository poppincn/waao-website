import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

// 数字进入视口时从 0 跳到目标值；服务端输出的就是最终数字，没有脚本时照样可读
export default function Counter({ value }: { value: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    const reduce = useReducedMotion();
    const inView = useInView(ref, { once: true, amount: 0.6 });
    const decimals = (value.split(".")[1] ?? "").length;
    const target = Number.parseFloat(value);

    useEffect(() => {
        const element = ref.current;
        if (!element || reduce || Number.isNaN(target)) return;
        if (!inView) {
            element.textContent = (0).toFixed(decimals);
            return;
        }
        const controls = animate(0, target, {
            duration: 1.8,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: current => (element.textContent = current.toFixed(decimals))
        });
        return () => {
            controls.stop();
            element.textContent = value;
        };
    }, [inView, reduce, target, decimals, value]);

    return <span ref={ref}>{value}</span>;
}
