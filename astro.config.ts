import node from "@astrojs/node";
import react from "@astrojs/react";
import { defineConfig, memoryCache, sessionDrivers } from "astro/config";
import { fileURLToPath } from "node:url";
import emdash from "emdash/astro";
import { postgres } from "emdash/db";
import { poppinAccount } from "./src/auth/provider.ts";
import { canvasPath } from "./src/cms/edit/protocol.ts";
import { defaultLocale, locales } from "./src/i18n/locales.ts";

export default defineConfig({
    output: "server",
    adapter: node({ mode: "standalone" }),
    server: { host: "127.0.0.1", port: 5180 },
    i18n: { defaultLocale, locales: [...locales] },
    // 页面渲染一次后放在内存里，后台改了内容再失效；访客看到的速度接近静态文件。
    // 只认网站用到的参数：在地址后面随便加参数，不会每种都渲染、都存一份（一份二百多 KB）
    cache: {
        provider: {
            ...memoryCache({ max: 200, query: { include: ["page", "_preview"] } }),
            // 在它外面数爬虫，见文件里的说明
            entrypoint: new URL("./src/cms/visits/page-cache.ts", import.meta.url)
        }
    },
    // 后台的登录会话放在运行目录的 .data 里，线上挂成数据卷；七天没用就要重新登录
    session: { driver: sessionDrivers.fsLite({ base: ".data/sessions" }), ttl: 7 * 24 * 60 * 60 },
    build: { assets: "assets" },
    integrations: [
        react(),
        emdash({
            // 连接信息不写进构建产物：pg 在运行时读 PGHOST、PGUSER、PGPASSWORD 等环境变量
            database: postgres({ pool: { min: 0, max: 10 } }),
            storage: { entrypoint: fileURLToPath(new URL("./src/cms/storage.ts", import.meta.url)), config: {} },
            // 首屏短片的完整版有几十 MB
            maxUploadSize: 300 * 1024 * 1024,
            // 外部代理的接口。代理能做什么由 src/cms/agents 把关：默认只能起草，由人审核后上线
            mcp: true,
            // 它自带的「编辑模式」对不上我们的页面，用自己的「编辑此页」，见 src/layouts/Base.astro
            toolbar: false,
            plugins: [
                {
                    id: "review",
                    version: "1.0.0",
                    displayName: "审核、操作记录、代理、搜索与 AI、访问统计",
                    description:
                        "审核同事和代理提交的改动，记录谁做了什么，管理接入的代理，检查搜索引擎和 AI 读到的内容，统计访问量",
                    entrypoint: fileURLToPath(new URL("./src/cms/review/plugin.ts", import.meta.url)),
                    adminEntry: fileURLToPath(new URL("./src/cms/review/admin/index.tsx", import.meta.url)),
                    adminPages: [
                        { path: "/submissions", label: "审核", icon: "list-checks" },
                        { path: "/activity", label: "操作记录", icon: "clock-counter-clockwise" },
                        { path: "/agents", label: "代理", icon: "robot" },
                        { path: "/search", label: "搜索与 AI", icon: "globe" },
                        { path: "/visits", label: "访问统计", icon: "chart-bar" }
                    ],
                    adminWidgets: [{ id: "waiting", title: "审核", size: "third" }]
                }
            ],
            authProviders: [poppinAccount],
            // 表结构由发布时的 scripts/cms.ts 升级，网站进程只检查、不改表
            migrations: { runtime: "check" },
            admin: {
                siteName: "哇奥文化官网",
                logo: "/favicon.svg",
                favicon: "/favicon.svg",
                footerLabel: false,
                // 官网没用到的功能不占位置
                hiddenNavItems: ["comments", "widgets", "sections", "bylines", "import"]
            },
            // 后台用系统字体：默认会在构建时去 Google 下载字体，国内服务器连不上
            fonts: false
        }),
        {
            // 编辑页面时嵌在后台里的那一页。地址要在 /_emdash 下面：登录和角色由那里统一把关
            name: "canvas",
            hooks: {
                "astro:config:setup": ({ injectRoute }) =>
                    injectRoute({
                        pattern: canvasPath,
                        entrypoint: new URL("./src/cms/edit/canvas.astro", import.meta.url)
                    })
            }
        }
    ],
    vite: {
        // 主包是 react-dom + motion；3D 海报环（three.js，约 920 KB）按需加载，不在首屏
        build: { chunkSizeWarningLimit: 1000 }
    }
});
