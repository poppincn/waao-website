const steps = [480, 800, 1200, 1600, 2400];
const largest = steps.at(-1)!;
const resizable = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** 一张图要缩出哪几种宽度。不超过最大宽度的 WebP、AVIF 本身就是最大的那一种，不用再压一遍 */
export function widthsFor(width: number, mimeType: string): number[] {
    if (!width || !resizable.includes(mimeType)) return [];
    const smaller = steps.filter(step => step < width * 0.9);
    const ready = width <= largest && /webp|avif/.test(mimeType);
    return ready ? smaller : [...new Set([...smaller, Math.min(width, largest)])];
}
