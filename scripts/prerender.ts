// 预渲染：pnpm build 的最后一步。
// 用服务端构建产物把四种语言各渲染成一份静态 HTML（/、/zh-Hant/、/en/、/ja/），
// 写好各自的 <title>、描述、canonical 与 hreflang，再生成 sitemap.xml 与 robots.txt。
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

interface Rendered {
    html: string;
    lang: string;
    title: string;
    description: string;
    siteName: string;
}

interface ServerEntry {
    render: (locale: string) => Rendered;
    locales: readonly string[];
    defaultLocale: string;
    localePath: (locale: string) => string;
    localeInfo: Record<string, { htmlLang: string; ogLocale: string }>;
}

const root = join(import.meta.dirname, "..");
const client = join(root, "dist", "client");
const serverEntry = join(root, "dist", "server", "entry-server.js");

// 站点地址与环境由构建参数给出；开发环境整站不让搜索引擎收录
const siteUrl = (process.env.VITE_SITE_URL ?? "https://www.waao.com.cn").replace(/\/$/, "");
const production = process.env.VITE_SITE_ENV === "production";

// 首屏就会用到的字体提前加载：拉丁标题与正文，加上本语言的中日文常规字重（英文页不需要）
const preloadFonts: Record<string, string[]> = {
    "zh-Hans": ["anton", "inter", "sc-400"],
    "zh-Hant": ["anton", "inter", "tc-400"],
    en: ["anton", "inter"],
    ja: ["anton", "inter", "jp-400"]
};

const escape = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function main() {
    const template = await readFile(join(client, "index.html"), "utf8");
    const server = (await import(pathToFileURL(serverEntry).href)) as ServerEntry;
    const { locales, localePath, localeInfo, defaultLocale } = server;
    const assets = await readdir(join(client, "assets"));
    const fontLinks = (locale: string) =>
        (preloadFonts[locale] ?? []).map(name => {
            const file = assets.find(asset => asset.startsWith(`${name}-`) && asset.endsWith(".woff2"));
            if (!file) throw new Error(`没有找到字体 ${name}`);
            return `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin />`;
        });

    const alternates = [
        ...locales.map(
            locale =>
                `<link rel="alternate" hreflang="${localeInfo[locale].htmlLang}" href="${siteUrl}${localePath(locale)}" />`
        ),
        `<link rel="alternate" hreflang="x-default" href="${siteUrl}${localePath(defaultLocale)}" />`
    ];

    for (const locale of locales) {
        const page = server.render(locale);
        const url = `${siteUrl}${localePath(locale)}`;
        const head = [
            `<title>${escape(page.title)}</title>`,
            `<meta name="description" content="${escape(page.description)}" />`,
            production ? "" : `<meta name="robots" content="noindex, nofollow" />`,
            `<link rel="canonical" href="${url}" />`,
            ...fontLinks(locale),
            ...alternates,
            `<meta property="og:type" content="website" />`,
            `<meta property="og:site_name" content="${escape(page.siteName)}" />`,
            `<meta property="og:title" content="${escape(page.title)}" />`,
            `<meta property="og:description" content="${escape(page.description)}" />`,
            `<meta property="og:url" content="${url}" />`,
            `<meta property="og:locale" content="${localeInfo[locale].ogLocale}" />`,
            // 分享卡片图：四种语言共用一张（public/og.jpg，首屏截图，1200×630）
            `<meta property="og:image" content="${siteUrl}/og.jpg" />`,
            `<meta property="og:image:width" content="1200" />`,
            `<meta property="og:image:height" content="630" />`,
            `<meta property="og:image:alt" content="${escape(page.siteName)}" />`,
            `<meta name="twitter:card" content="summary_large_image" />`
        ]
            .filter(Boolean)
            .join("\n        ");

        const html = template
            .replace(/<html lang="[^"]*"/, `<html lang="${page.lang}"`)
            .replace(/<title>[^<]*<\/title>\s*/, "")
            .replace("<!--app-head-->", head)
            .replace("<!--app-html-->", page.html);

        if (html.includes("<!--app-")) throw new Error(`${locale}：模板占位符没有替换干净`);
        const directory = join(client, localePath(locale));
        await mkdir(directory, { recursive: true });
        await writeFile(join(directory, "index.html"), html);
        console.log(`预渲染 ${localePath(locale)} → ${page.title}`);
    }

    const today = new Date().toISOString().slice(0, 10);
    const sitemap = [
        `<?xml version="1.0" encoding="UTF-8"?>`,
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
        ...locales.map(locale =>
            [
                `  <url>`,
                `    <loc>${siteUrl}${localePath(locale)}</loc>`,
                `    <lastmod>${today}</lastmod>`,
                ...locales.map(
                    other =>
                        `    <xhtml:link rel="alternate" hreflang="${localeInfo[other].htmlLang}" href="${siteUrl}${localePath(other)}" />`
                ),
                `  </url>`
            ].join("\n")
        ),
        `</urlset>`,
        ``
    ].join("\n");
    await writeFile(join(client, "sitemap.xml"), sitemap);
    await writeFile(
        join(client, "robots.txt"),
        production ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n` : `User-agent: *\nDisallow: /\n`
    );

    // 服务端构建产物只在预渲染时用，不随站点发布
    await rm(join(root, "dist", "server"), { recursive: true, force: true });
}

await main();
