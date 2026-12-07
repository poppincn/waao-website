import { useSyncExternalStore } from "react";

// 媒体查询：服务端渲染时按 fallback 处理，水合后以浏览器为准
export function useMediaQuery(query: string, fallback = false): boolean {
    return useSyncExternalStore(
        onChange => {
            const list = window.matchMedia(query);
            list.addEventListener("change", onChange);
            return () => list.removeEventListener("change", onChange);
        },
        () => window.matchMedia(query).matches,
        () => fallback
    );
}

// 有精确指针（鼠标、触控板）时才做光标跟随与悬停效果
export function useFinePointer(): boolean {
    return useMediaQuery("(hover: hover) and (pointer: fine)");
}

export function useNarrow(): boolean {
    return useMediaQuery("(width < 820px)");
}

const noop = () => () => {};

// 只在浏览器里为 true，用来推迟只能在客户端渲染的部分（WebGL 等）
export function useHydrated(): boolean {
    return useSyncExternalStore(
        noop,
        () => true,
        () => false
    );
}
