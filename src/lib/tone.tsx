import { useInView } from "motion/react";
import { useContext, useEffect, useRef, type ReactNode } from "react";
import { ToneContext, type Tone } from "./tone-context";

interface SectionProps {
    id?: string;
    tone: Tone;
    className?: string;
    labelledBy?: string;
    children: ReactNode;
}

// 区块越过视口中线时，整站切到它的明暗基调
export function Section({ id, tone, className = "", labelledBy, children }: SectionProps) {
    const ref = useRef<HTMLElement>(null);
    const setTone = useContext(ToneContext);
    const active = useInView(ref, { margin: "-50% 0px -50% 0px" });
    useEffect(() => {
        if (active) setTone(tone);
    }, [active, tone, setTone]);
    return (
        <section ref={ref} id={id} data-tone={tone} aria-labelledby={labelledBy} className={`section ${className}`}>
            {children}
        </section>
    );
}

interface KickerProps {
    index: number;
    code: string;
    label: string;
}

export function Kicker({ index, code, label }: KickerProps) {
    return (
        <p className="kicker">
            <b>{String(index).padStart(2, "0")}</b>
            {code}
            <span>/ {label}</span>
        </p>
    );
}
