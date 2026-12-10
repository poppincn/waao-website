// 三维海报环（电脑版与手机版）共用的两个小工具

/** 页面加载完、浏览器空闲时再执行，用来在后台预载大块脚本；返回取消函数 */
export function whenIdle(task: () => void): () => void {
    let cancelled = false;
    const run = () => {
        if (!cancelled) task();
    };
    const schedule = () => {
        if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 3000 });
        else window.setTimeout(run, 1000);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
        cancelled = true;
        window.removeEventListener("load", schedule);
    };
}

export function supportsWebGL(): boolean {
    try {
        const canvas = document.createElement("canvas");
        return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
        return false;
    }
}
