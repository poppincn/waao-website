import { describe, expect, it } from "vitest";
import { widthsFor } from "./image-widths";

describe("一张图缩出哪几种宽度", () => {
    it("相机拍的大图最大到 2400，另外几种更小", () =>
        expect(widthsFor(6000, "image/jpeg")).toEqual([160, 320, 480, 800, 1200, 1600, 2400]));
    it("JPEG、PNG 在原来的宽度上也转一份 WebP", () => {
        expect(widthsFor(1080, "image/jpeg")).toEqual([160, 320, 480, 800, 1080]);
        expect(widthsFor(300, "image/png")).toEqual([160, 300]);
    });
    it("本来就是 WebP 的只做更小的，差不多宽的不做", () => {
        expect(widthsFor(1672, "image/webp")).toEqual([160, 320, 480, 800, 1200]);
        expect(widthsFor(500, "image/webp")).toEqual([160, 320]);
    });
    it("矢量图、动图和不知道尺寸的不动", () => {
        expect(widthsFor(1000, "image/svg+xml")).toEqual([]);
        expect(widthsFor(1000, "image/gif")).toEqual([]);
        expect(widthsFor(0, "image/jpeg")).toEqual([]);
    });
});
