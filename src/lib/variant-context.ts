import { createContext, useContext } from "react";
import { useHydrated, useNarrow } from "./hooks";

export type VariantKind = "narrow" | "wide";

export const VariantContext = createContext<VariantKind | null>(null);

/** 当前这套版式是否该带上 id：预渲染时手机版优先（手机是主要访问设备），水合后以实际屏宽为准 */
export function useVariantId(id: string): string | undefined {
    const kind = useContext(VariantContext);
    const hydrated = useHydrated();
    const isNarrow = useNarrow();
    if (kind === null) return id;
    const owner: VariantKind = hydrated ? (isNarrow ? "narrow" : "wide") : "narrow";
    return kind === owner ? id : undefined;
}
