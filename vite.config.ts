import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import react from "@vitejs/plugin-react";
import QRCode from "qrcode";
import { defineConfig, type Plugin } from "vite";
import { contact } from "./src/content/brand.ts";

const mediaTypes: Record<string, string> = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".mp4": "video/mp4"
};

/**
 * 图片与视频放在火山引擎 TOS 上，不进仓库。开发时从本地 media/ 目录提供 /media/*，
 * 视频要支持 Range 请求，浏览器才能拖动进度。
 */
function localMedia(): Plugin {
    const root = join(import.meta.dirname, "media");
    return {
        name: "waao-local-media",
        apply: "serve",
        configureServer(server) {
            server.middlewares.use("/media", (request, response, next) => {
                const path = normalize(join(root, decodeURIComponent((request.url ?? "/").split("?")[0])));
                if (!path.startsWith(root) || !existsSync(path) || !statSync(path).isFile()) return next();
                const size = statSync(path).size;
                const type = mediaTypes[extname(path)] ?? "application/octet-stream";
                const range = /bytes=(\d*)-(\d*)/.exec(request.headers.range ?? "");
                if (range) {
                    const start = range[1] ? Number(range[1]) : 0;
                    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
                    response.writeHead(206, {
                        "Content-Type": type,
                        "Content-Length": end - start + 1,
                        "Content-Range": `bytes ${start}-${end}/${size}`,
                        "Accept-Ranges": "bytes"
                    });
                    createReadStream(path, { start, end }).pipe(response);
                    return;
                }
                response.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" });
                createReadStream(path).pipe(response);
            });
        }
    };
}

/** 企业微信咨询二维码在构建时生成成 SVG，页面里不带二维码库 */
function wecomQr(): Plugin {
    const id = "virtual:wecom-qr";
    return {
        name: "waao-wecom-qr",
        resolveId: source => (source === id ? `\0${id}` : undefined),
        async load(source) {
            if (source !== `\0${id}`) return;
            const svg = await QRCode.toString(contact.wecom, {
                type: "svg",
                margin: 0,
                errorCorrectionLevel: "M",
                color: { dark: "#0d0b10", light: "#0000" }
            });
            return `export default ${JSON.stringify(svg)};`;
        }
    };
}

// 手机版原型页（/preview/mobile/）只进开发环境的构建，正式环境不带
const production = process.env.VITE_SITE_ENV === "production";
const root = import.meta.dirname;

export default defineConfig({
    plugins: [react(), localMedia(), wecomQr()],
    server: { host: "127.0.0.1", port: 5180, strictPort: true },
    build: {
        // 主包是 react-dom + motion（约 510 KB，gzip 后约 165 KB）；3D 海报环（three.js，约 920 KB）按需加载，不在首屏
        chunkSizeWarningLimit: 1000,
        rolldownOptions: {
            input: {
                main: join(root, "index.html"),
                ...(production ? {} : { preview: join(root, "preview", "mobile", "index.html") })
            }
        }
    }
});
