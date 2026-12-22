import { afterEach, describe, expect, it, vi } from "vitest";
import { createStorage } from "./storage";

afterEach(() => vi.unstubAllEnvs());

describe("浏览器直传的地址", () => {
    const sign = async () =>
        new URL((await createStorage().getSignedUploadUrl({ key: "a.webp", contentType: "image/webp" })).url);

    it("线上用公网地址，桶名在域名里", async () => {
        vi.stubEnv("S3_ENDPOINT", "https://tos-s3-cn-guangzhou.ivolces.com");
        vi.stubEnv("S3_PUBLIC_ENDPOINT", "https://tos-s3-cn-guangzhou.volces.com");
        vi.stubEnv("S3_REGION", "cn-guangzhou");
        vi.stubEnv("S3_BUCKET", "waao-website-development");
        vi.stubEnv("S3_ACCESS_KEY_ID", "id");
        vi.stubEnv("S3_SECRET_ACCESS_KEY", "secret");
        const url = await sign();
        expect(url.host).toBe("waao-website-development.tos-s3-cn-guangzhou.volces.com");
        expect(url.pathname).toBe("/a.webp");
        expect(url.search).not.toMatch(/checksum/i);
    });
});
