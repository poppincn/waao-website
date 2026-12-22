// 三维海报环（电脑版与手机版）共用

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
