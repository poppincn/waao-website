import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace, type Texture } from "three";
import type { BlockData } from "../cms/blocks";

export type Poster = BlockData<"global">["posters"][number];

// 三维海报环（电脑版 PosterRing 与手机版 MobileRing）共用的贴图加载

/**
 * 贴图地址加 ?gl 参数，与页面里 <img> 的非跨域请求分开缓存。
 * TOS 的响应不带 Vary: Origin：同一地址若先以非跨域方式进了缓存（预渲染的海报网格、看大图），
 * 或两种请求同时发出，贴图的跨域请求会拿到不带跨域头的缓存而读不到。
 * 电脑版曾因此在「海外案例」附近刷新或打开时整页黑屏（见 Global.tsx）。
 */
export const posterTextureUrl = (src: string) => (src.startsWith("data:") ? src : `${src}?gl=1`);

/** 浏览器空闲时把贴图先下载进缓存（只下载、不解码），滚到海报环时不用再等网络 */
export function warmPosterTextures(posters: Poster[]) {
    for (const poster of posters) {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.src = posterTextureUrl(poster.image.src);
    }
}

/**
 * 载入一张海报贴图，按 maxHeight 缩小后上传，原图（最高 1800）只会白占显存。
 * 失败（网络、跨域、防盗链）返回 null，只让这一张显示成色块，不抛错：
 * 先前用的 useLoader 一张失败就抛错，把整页卸掉变成黑屏。
 */
async function loadPosterTexture(src: string, maxHeight: number): Promise<Texture | null> {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = posterTextureUrl(src);
    try {
        await image.decode();
    } catch {
        return null;
    }
    const scale = Math.min(1, maxHeight / image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    // 上传到显卡后清空这块画布，内存里不再多留一份位图（上下文丢失时外层直接退回普通海报，不会重新上传）
    texture.onUpdate = () => {
        canvas.width = 0;
        canvas.height = 0;
    };
    return texture;
}

/** 全部海报的贴图，都有结果（成功或失败）后才返回；组件卸载时释放显存 */
export function usePosterTextures(posters: Poster[], maxHeight: number): (Texture | null)[] | null {
    const [textures, setTextures] = useState<(Texture | null)[] | null>(null);
    useEffect(() => {
        let alive = true;
        let loaded: (Texture | null)[] = [];
        void Promise.all(posters.map(poster => loadPosterTexture(poster.image.src, maxHeight))).then(result => {
            loaded = result;
            if (alive) setTextures(result);
            else result.forEach(texture => texture?.dispose());
        });
        return () => {
            alive = false;
            loaded.forEach(texture => texture?.dispose());
        };
    }, [posters, maxHeight]);
    return textures;
}
