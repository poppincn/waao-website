/**
 * 图片与视频的地址。素材放在火山引擎 TOS（开发、正式各一个桶），构建时用 VITE_MEDIA_BASE 指过去；
 * 本地开发不设时走 Vite 开发服务器提供的 /media（见 vite.config.ts）。
 */
const base = (import.meta.env.VITE_MEDIA_BASE ?? "/media").replace(/\/$/, "");

export function media(path: string): string {
    return `${base}/${path.replace(/^\//, "")}`;
}
