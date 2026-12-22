import { describe, expect, it } from "vitest";
import { atWidth, photo } from "./picture";

const picture = { src: "https://media.test/a.jpg", width: 1600, height: 900, alt: "" };

describe("按屏幕大小选图", () => {
    it("还没缩过的只有原图", () => {
        expect(photo(picture, "100vw")).toEqual({ src: picture.src, width: 1600, height: 900 });
        expect(atWidth(picture, 480)).toBe(picture.src);
    });

    it("缩好的和原图一起列出来", () => {
        expect(photo({ ...picture, widths: [480, 960] }, "50vw")).toMatchObject({
            srcSet:
                "https://media.test/a.jpg.w480.webp 480w, https://media.test/a.jpg.w960.webp 960w, " +
                "https://media.test/a.jpg 1600w",
            sizes: "50vw"
        });
    });

    it("同样宽度已经有压缩过的，或者原图太大，就不列原图", () => {
        expect(photo({ ...picture, widths: [480, 1600] }, "50vw").srcSet).not.toContain("a.jpg 1600w");
        expect(photo({ ...picture, width: 6000, widths: [480, 2400] }, "50vw").srcSet).not.toContain("6000w");
    });

    it("替换过的文件带着版本号", () => {
        const replaced = { ...picture, src: "https://media.test/a.jpg?v=2", widths: [480] };
        expect(atWidth(replaced, 400)).toBe("https://media.test/a.jpg.w480.webp?v=2");
        expect(atWidth(replaced, 9000)).toBe("https://media.test/a.jpg?v=2");
    });
});
