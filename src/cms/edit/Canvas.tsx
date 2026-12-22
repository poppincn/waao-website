// 编辑页面时左边那一页：和访客看到的用同一套组件，内容换成草稿。点哪里就选中哪里，改动由外面的表单发进来
import { useEffect, useMemo, useRef, useState } from "react";
import App from "../../App";
import type { Locale } from "../../i18n/locales";
import type { Site } from "../../lib/site-context";
import { blocks as blockTypes, type BlockName, type PageBlock } from "../blocks";
import type { Context } from "../fields";
import { inheritContact, toPageBlocks, type BlockRow } from "../page-blocks";
import styles from "./Canvas.module.css";
import type { FromCanvas, Path, Selection, ToCanvas } from "./protocol";
import { fieldAt, rectOf, spotAt, type Spot } from "./spots";

export interface CanvasProps {
    locale: Locale;
    site: Site;
    // 首页的「合作洽谈」，留空的栏目沿用它的
    front: PageBlock[];
    // 图片的地址，__key__ 换成媒体库里的键
    mediaUrl: string;
    sizes: Record<string, { widths: number[]; version: number }>;
}

const send = (message: FromCanvas) => window.parent.postMessage(message, location.origin);

const blockOf = (key: string) => document.querySelector(`[data-block="${CSS.escape(key)}"]`);

// 区块外面那一层不占位置（display: contents），范围取里面各部分合起来的
function areaOf(spot: Spot): { top: number; left: number; width: number; height: number } {
    const parts = spot instanceof HTMLElement && spot.dataset.block ? [...spot.children] : [spot];
    const rects = parts.map(rectOf).filter(({ width, height }) => width && height);
    if (!rects.length) return { top: 0, left: 0, width: 0, height: 0 };
    const top = Math.min(...rects.map(rect => rect.top));
    const left = Math.max(0, Math.min(...rects.map(rect => rect.left)));
    const right = Math.min(innerWidth, Math.max(...rects.map(rect => rect.right)));
    return { top, left, width: right - left, height: Math.max(...rects.map(rect => rect.bottom)) - top };
}

/** 选中的内容显示在哪里。没单独显示出来的字段，算整个区块 */
function find({ key, path }: Selection, rows: BlockRow[]): Spot | undefined {
    const block = blockOf(key);
    const row = rows.find(({ _key }) => _key === key);
    return block && row ? ((path && spotAt(block, row, path)) ?? block) : undefined;
}

const frames = async (count: number) => {
    for (let index = 0; index < count; index++) await new Promise(requestAnimationFrame);
};

/** 滚到看得见的地方 */
async function reveal(spot: Spot, block: Element, stopped: AbortSignal) {
    const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });
    // 收起来的回答先展开
    (spot instanceof Element ? spot : spot.parentElement)?.closest("details")?.setAttribute("open", "");
    const centerOf = () => {
        const { left, width } = rectOf(spot);
        return left + width / 2;
    };
    const whole = areaOf(block);
    if (spot !== block && (centerOf() < 0 || centerOf() > innerWidth) && whole.height > innerHeight) {
        // 「业务路径」钉在屏幕上，竖着滚、横着走：量一下头尾两处，算出滚到哪里它在中间
        const start = scrollY + whole.top;
        const distance = whole.height - innerHeight;
        jump(start);
        await frames(2);
        if (stopped.aborted) return;
        const first = centerOf();
        jump(start + distance);
        await frames(2);
        if (stopped.aborted) return;
        const moved = first - centerOf();
        if (moved > 0) jump(start + distance * Math.min(1, Math.max(0, (first - innerWidth / 2) / moved)));
        return;
    }
    const { top, height } = areaOf(spot);
    if (top >= 0 && top + Math.min(height, innerHeight / 2) <= innerHeight) return;
    jump(scrollY + top - (height > innerHeight * 0.8 ? 72 : (innerHeight - height) / 2));
}

/** 框住一处内容。页面在滚动、有动画，所以每一帧都跟着它 */
function Outline({ spot, label, strong = false }: { spot: Spot; label: string; strong?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const whole = spot instanceof HTMLElement && !!spot.dataset.block;
    useEffect(() => {
        let frame = requestAnimationFrame(function follow() {
            const box = ref.current;
            if (box) {
                const { top, left, width, height } = areaOf(spot);
                // 字的框往外让一点，整个区块的往里收，免得贴着窗口边看不见
                const gap = whole ? -2 : 6;
                box.hidden = !spot.isConnected || !width;
                box.style.transform = `translate(${left - gap}px, ${top - gap}px)`;
                box.style.width = `${width + gap * 2}px`;
                box.style.height = `${height + gap * 2}px`;
            }
            frame = requestAnimationFrame(follow);
        });
        return () => cancelAnimationFrame(frame);
    }, [spot, whole]);
    return (
        <div ref={ref} className={styles.outline} data-strong={strong || undefined} data-whole={whole || undefined}>
            {whole && <span>{label}</span>}
        </div>
    );
}

interface Pointed {
    key: string;
    path?: Path;
    spot: Spot;
}

const undoKeys = (event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
    event.preventDefault();
    send({ type: event.shiftKey ? "redo" : "undo" });
};

export default function Canvas({ locale, site, front, mediaUrl, sizes }: CanvasProps) {
    const [rows, setRows] = useState<BlockRow[]>();
    const [selected, setSelected] = useState<Selection | null>(null);
    const [hovered, setHovered] = useState<Pointed>();
    const [spot, setSpot] = useState<Spot>();
    const latest = useRef<BlockRow[]>([]);
    const [decoded] = useState(() => new WeakMap<BlockRow, unknown>());

    const context = useMemo<Context>(
        () => ({
            mediaUrl: key => {
                const version = sizes[key]?.version;
                return mediaUrl.replace("__key__", key) + (version ? `?v=${version}` : "");
            },
            widths: key => sizes[key]?.widths ?? []
        }),
        [mediaUrl, sizes]
    );

    useEffect(() => {
        const receive = ({ source, origin, data }: MessageEvent<ToCanvas>) => {
            if (source !== window.parent || origin !== location.origin) return;
            if (data.type === "rows") {
                const known = new Map([...latest.current, ...data.changed].map(row => [row._key, row]));
                latest.current = data.order.map(key => known.get(key)!);
                setRows(latest.current);
            } else if (data.type === "select") setSelected(data.selection);
        };
        // 换成手机宽度后整页重新排过，再滚到选中的那一处
        let timer = 0;
        const resize = () => {
            clearTimeout(timer);
            timer = window.setTimeout(() => setSelected(now => now && { ...now }), 200);
        };
        window.addEventListener("resize", resize);
        window.addEventListener("message", receive);
        window.addEventListener("keydown", undoKeys);
        send({ type: "ready" });
        return () => {
            clearTimeout(timer);
            window.removeEventListener("resize", resize);
            window.removeEventListener("message", receive);
            window.removeEventListener("keydown", undoKeys);
        };
    }, []);

    useEffect(() => {
        const pointAt = ({ target, clientX, clientY }: MouseEvent): Pointed | undefined => {
            const block = target instanceof Element ? target.closest<HTMLElement>("[data-block]") : null;
            const row = latest.current.find(({ _key }) => _key === block?.dataset.block);
            if (!block || !row) return;
            return { key: row._key, ...(fieldAt(block, row, clientX, clientY) ?? { spot: block }) };
        };
        let frame = 0;
        const move = (event: PointerEvent) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const next = pointAt(event);
                setHovered(now => (now?.spot === next?.spot ? now : next));
            });
        };
        const leave = () => setHovered(undefined);
        const click = (event: MouseEvent) => {
            const { target } = event;
            if (!(target instanceof Element)) return;
            // 链接不跳走。没对上字段的按钮照常用：翻页、换一张这些还要能点
            const pointed = pointAt(event);
            const control = target.closest("button, [role='button']");
            if (target.closest("a") || (pointed?.path && !target.closest("summary"))) event.preventDefault();
            if (!pointed) return;
            if (control && !pointed.path) return;
            event.stopPropagation();
            send({ type: "select", selection: { key: pointed.key, ...(pointed.path ? { path: pointed.path } : {}) } });
        };
        document.addEventListener("pointermove", move);
        document.documentElement.addEventListener("pointerleave", leave);
        document.addEventListener("click", click, true);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener("pointermove", move);
            document.documentElement.removeEventListener("pointerleave", leave);
            document.removeEventListener("click", click, true);
        };
    }, []);

    // 改字之后显示的位置可能换了一个元素，重新找
    useEffect(() => {
        setSpot(selected ? find(selected, latest.current) : undefined);
    }, [selected, rows]);

    // 从表单里选的，滚到看得见的地方
    useEffect(() => {
        if (!selected) return;
        const target = find(selected, latest.current);
        const block = blockOf(selected.key);
        if (!target || !block) return;
        const stop = new AbortController();
        void reveal(target, block, stop.signal);
        return () => stop.abort();
    }, [selected]);

    const page = useMemo(
        () => rows && inheritContact(toPageBlocks(rows, context, decoded), front),
        [rows, context, front, decoded]
    );
    if (!page) return null;
    const nameOf = (key: string) => {
        const type = rows?.find(({ _key }) => _key === key)?._type as BlockName;
        return blockTypes[type]?.label ?? "";
    };
    return (
        <>
            <App locale={locale} site={site} blocks={page} editing />
            {hovered && hovered.spot !== spot && <Outline spot={hovered.spot} label={nameOf(hovered.key)} />}
            {spot && selected && <Outline spot={spot} label={nameOf(selected.key)} strong />}
        </>
    );
}
