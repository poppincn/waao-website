import { createContext } from "react";

export type Tone = "dark" | "light";

// 区块把自己的明暗基调报给整站
export const ToneContext = createContext<(tone: Tone) => void>(() => {});
