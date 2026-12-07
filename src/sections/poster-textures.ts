import { useLoader } from "@react-three/fiber";
import { TextureLoader } from "three";
import { posters } from "../content/media";
import { media } from "../lib/media";

// 海报环的贴图地址与加载设置，PosterRing 与预载共用，缓存才对得上
export const posterUrls = posters.map(poster => media(poster.image.src));

// TOS 上的图片跨域，贴图需要 CORS；桶里要放行站点域名
export function prepare(loader: TextureLoader) {
    loader.setCrossOrigin("anonymous");
}

// 提前把十二张海报载入 useLoader 的缓存，滚到海报环时不用再等下载
export function preloadPosters() {
    useLoader.preload(TextureLoader, posterUrls, prepare);
}
