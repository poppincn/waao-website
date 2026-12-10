import type { ReactNode } from "react";
import { useHydrated, useNarrow } from "./hooks";
import { VariantContext } from "./variant-context";

/**
 * 手机版与电脑版结构不同的区块，用它在两套版式之间切换。
 * 预渲染的 HTML 里两套都有，按屏宽用 CSS 只显示一套（global.css 的 .variant-*），首屏不用等脚本、不会闪；
 * 水合后只留下当前屏宽那一套，另一套卸载，不占内存、不跑动画。
 * 两套里的 id（如标题的 id）用 useVariantId 取，同一时刻只有一套带上，页面里不会有重复的 id。
 */
export function Variant({ narrow, wide }: { narrow: ReactNode; wide: ReactNode }) {
    const hydrated = useHydrated();
    const isNarrow = useNarrow();
    return (
        <>
            <div className="variant-narrow">
                {(!hydrated || isNarrow) && <VariantContext.Provider value="narrow">{narrow}</VariantContext.Provider>}
            </div>
            <div className="variant-wide">
                {(!hydrated || !isNarrow) && <VariantContext.Provider value="wide">{wide}</VariantContext.Provider>}
            </div>
        </>
    );
}
