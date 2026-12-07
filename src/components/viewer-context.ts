import { createContext, useContext } from "react";
import type { Picture } from "../content/media";

export type ViewerItem =
    | { kind: "image"; picture: Picture; alt: string; caption?: string }
    | { kind: "video"; src: string; poster: string; title: string };

export type Open = (items: ViewerItem[], index?: number) => void;

export const ViewerContext = createContext<Open>(() => {});

// 任意区块里打开大图或短片
export function useViewer(): Open {
    return useContext(ViewerContext);
}
