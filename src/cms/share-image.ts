// 分享到微信、领英等处时显示的图。后台没有单独选的话，用这一页第一张适合横着裁的图
import { isPicture, type Picture } from "./fields";
import { cardKey, cardSize, type Sizes } from "./images";

export interface ShareImage {
    src: string;
    width?: number;
    height?: number;
    alt?: string;
}

export function picturesIn(value: unknown): Picture[] {
    if (Array.isArray(value)) return value.flatMap(picturesIn);
    if (!value || typeof value !== "object") return [];
    return isPicture(value) ? [value] : Object.values(value).flatMap(picturesIn);
}

// 竖版海报裁成横图只剩中间一条，太小的放大会糊。缩好过几种宽度的才是能处理的格式
const fits = ({ width, height, widths }: Picture) =>
    widths?.length && width >= 1000 && width / height >= 1.2 && width / height <= 3;

export function shareImage(pictures: Picture[], sizes: Pick<Sizes, "card">): ShareImage | null {
    const picture = pictures.find(fits);
    if (!picture) return null;
    const [, folder, key, query = ""] = picture.src.match(/^(.*\/)([^/?]+)(\?.*)?$/)!;
    return sizes.card(key!) ? { src: `${folder}${cardKey(key!)}${query}`, ...cardSize, alt: picture.alt } : null;
}
