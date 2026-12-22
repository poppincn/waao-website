import { describe, expect, it, vi } from "vitest";
import { siteUrl } from "../lib/site-env";
import { picturesIn, shareImage } from "./share-image";

vi.mock("emdash/runtime", () => ({}));

const picture = (src: string, width: number, height: number, widths = [480]) => ({
    src,
    width,
    height,
    widths,
    alt: ""
});
const poster = picture("/file/poster.jpg", 1200, 1800);
const still = picture("/file/still.jpg?v=2", 1920, 1080);

describe("分享图", () => {
    it("按出现的先后找到区块里的图片", () => {
        expect(picturesIn([{ data: { items: [{ cover: poster }], still } }])).toEqual([poster, still]);
    });

    it("跳过竖版海报，用第一张横图，保留替换过几次的标记", () => {
        expect(shareImage([poster, still], { card: () => true })).toEqual({
            src: `${siteUrl}/_emdash/api/media/file/still.jpg.w1200x630.jpg?v=2`,
            width: 1200,
            height: 630,
            alt: ""
        });
    });

    it("还没裁好、没有合适的图时都不给", () => {
        const card = vi.fn(() => false);
        expect(shareImage([still], { card })).toBeNull();
        expect(card).toHaveBeenCalledWith("still.jpg");
        expect(shareImage([poster, picture("/file/small.jpg", 600, 400)], { card: () => true })).toBeNull();
    });
});
