import { createContext, useContext } from "react";
import type { BlockData, BlockName, PageBlock } from "./blocks";

export const BlockContext = createContext<PageBlock | null>(null);

/** 当前区块的编号，用在标题上方的小字里 */
export function useBlockNumber(): number {
    return useContext(BlockContext)!.number;
}

/** 当前区块在后台填的内容 */
export function useBlock<N extends BlockName>(type: N): BlockData<N> {
    const block = useContext(BlockContext);
    if (block?.type !== type) throw new Error(`这里应该是 ${type} 区块`);
    return block.data as BlockData<N>;
}
