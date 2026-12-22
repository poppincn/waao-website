import { createContext, useContext } from "react";
import type { BlockData, BlockName, PageBlock } from "./blocks";

// first：页面的第一块，它的标题就是整页的一级标题
export const BlockContext = createContext<(PageBlock & { first?: boolean }) | null>(null);

/** 当前区块的编号，用在标题上方的小字里 */
export function useBlockNumber(): number {
    return useContext(BlockContext)!.number;
}

/** 当前区块的大标题用几级 */
export function useHeading(): "h1" | "h2" {
    return useContext(BlockContext)?.first ? "h1" : "h2";
}

/** 当前区块在后台填的内容 */
export function useBlock<N extends BlockName>(type: N): BlockData<N> {
    const block = useContext(BlockContext);
    if (block?.type !== type) throw new Error(`这里应该是 ${type} 区块`);
    return block.data as BlockData<N>;
}
