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
        const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
        // 检测用的上下文立即释放，不占着显存等回收（浏览器同时能开的 WebGL 上下文也有上限）
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        return !!gl;
    } catch {
        return false;
    }
}
