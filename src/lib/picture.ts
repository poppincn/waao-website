import type { Picture } from "../cms/fields";

// 缩好的图和原图放在一起，名字是原图后面加上宽度（见 src/cms/images.ts）
const resized = (src: string, width: number) => src.replace(/(\?.*)?$/, query => `.w${width}.webp${query}`);

const largest = 2400;

/** 可以选的几种大小，从小到大。原图已经有同样宽的一份，或者实在太大时，不再列原图 */
function candidates({ src, width, widths = [] }: Picture): { src: string; width: number }[] {
    const list = widths.map(size => ({ src: resized(src, size), width: size }));
    return widths.includes(width) || (widths.length && width > largest) ? list : [...list, { src, width }];
}

/** <img> 的地址与尺寸。sizes 写这张图在页面上有多宽，浏览器据此挑一张下载 */
export function photo(picture: Picture, sizes: string) {
    const { src, width, height } = picture;
    if (!picture.widths?.length) return { src, width, height };
    const srcSet = candidates(picture)
        .map(item => `${item.src} ${item.width}w`)
        .join(", ");
    return { src, srcSet, sizes, width, height };
}

/** 铺满一块区域、多出来的裁掉时，图有多宽：竖屏上放横图，图比屏幕宽得多 */
export const covering = ({ width: x, height: y }: Picture, width: string, height: string) =>
    `max(${width}, calc(${height} * ${(x / y).toFixed(3)}))`;

export const cover = (picture: Picture, width: string, height: string) =>
    photo(picture, covering(picture, width, height));

/** 只能给一个地址的地方（视频封面、三维贴图）用：够宽的里面最小的一张 */
export function atWidth(picture: Picture, width: number): string {
    const list = candidates(picture);
    return (list.find(item => item.width >= width) ?? list.at(-1)!).src;
}
