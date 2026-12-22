// 生成网站用的子集字体：pnpm fonts
//
// 字体源文件来自 google/fonts 仓库的固定提交（全部为 SIL Open Font License 1.1），下载到 .cache/fonts 并校验 sha256。
// 中文标题字体按每种语言实际用到的字裁剪，生成结果与字表一起提交进仓库；
// 文案改动后若出现新字，scripts/fonts.test.ts 会失败并提示重新运行本脚本。
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import subsetFont from "subset-font";
import { brandName, icp } from "../src/content/brand.ts";
import { content } from "../cms/content.ts";
import { homes } from "../cms/home.ts";
import { texts } from "../cms/pages.ts";
import { localeInfo, type Locale } from "../src/i18n/locales.ts";
import en from "../src/i18n/messages/en.ts";
import ja from "../src/i18n/messages/ja.ts";
import zhHans from "../src/i18n/messages/zh-Hans.ts";
import zhHant from "../src/i18n/messages/zh-Hant.ts";

const commit = "cc5661d43cd4f9aad5567033a8e15ca28dc35c86";
const root = join(import.meta.dirname, "..");
const cacheDir = join(root, ".cache", "fonts");
const outDir = join(root, "src", "assets", "fonts");

interface Source {
    file: string;
    path: string;
    sha256: string;
}

const sources = {
    anton: {
        file: "Anton-Regular.ttf",
        path: "ofl/anton/Anton-Regular.ttf",
        sha256: "a4ba3a92350ebb031da0cb47630ac49eb265082ca1bc0450442f4a83ab947cab"
    },
    antonLicense: {
        file: "Anton-OFL.txt",
        path: "ofl/anton/OFL.txt",
        sha256: "ee67e6ee22790b7929f1a3769ca2801d565c64b5a9096942c1adf5596de9c9e4"
    },
    inter: {
        file: "Inter[opsz,wght].ttf",
        path: "ofl/inter/Inter%5Bopsz,wght%5D.ttf",
        sha256: "29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031"
    },
    interLicense: {
        file: "Inter-OFL.txt",
        path: "ofl/inter/OFL.txt",
        sha256: "5b9321a4298cfeb6b34354164a1c3afc3db114569984c502b9b35d988fd58c57"
    },
    notoSC: {
        file: "NotoSansSC[wght].ttf",
        path: "ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf",
        sha256: "a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da"
    },
    notoLicense: {
        file: "NotoSansCJK-OFL.txt",
        path: "ofl/notosanssc/OFL.txt",
        sha256: "1c05c68c34f9708415aada51f17e1b0092d2cea709bf4a94cd38114f9e73d7d9"
    },
    notoTC: {
        file: "NotoSansTC[wght].ttf",
        path: "ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf",
        sha256: "864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f"
    },
    notoJP: {
        file: "NotoSansJP[wght].ttf",
        path: "ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf",
        sha256: "c2f3b4d463500a2ddcd3849cded1fceeb9fd6d1c32e6cbecd568453ba50fc68f"
    }
} satisfies Record<string, Source>;

async function fetchSource(source: Source): Promise<Buffer> {
    const target = join(cacheDir, source.file);
    let data = await readFile(target).catch(() => undefined);
    if (!data) {
        const url = `https://raw.githubusercontent.com/google/fonts/${commit}/${source.path}`;
        console.log(`下载 ${url}`);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`下载失败 ${response.status}：${url}`);
        data = Buffer.from(await response.arrayBuffer());
        await mkdir(cacheDir, { recursive: true });
        await writeFile(target, data);
    }
    const digest = createHash("sha256").update(data).digest("hex");
    if (digest !== source.sha256) throw new Error(`${source.file} 校验失败：${digest}`);
    return data;
}

// 收集一组文案里所有字符串
function collect(value: unknown, into: string[] = []): string[] {
    if (typeof value === "string") into.push(value);
    else if (Array.isArray(value)) value.forEach(item => collect(item, into));
    else if (value && typeof value === "object") Object.values(value).forEach(item => collect(item, into));
    return into;
}

// 只留 ASCII 以外的字符；英文与数字由 Anton / Inter 负责
function wideChars(texts: string[]): string {
    const chars = new Set<string>();
    for (const text of texts) for (const char of text) if (char.codePointAt(0)! > 0x7e) chars.add(char);
    return [...chars].sort().join("");
}

// 初始内容（含图片说明）、导航与分类；之后在后台新写的字由完整字体补上，见 src/layouts/Base.astro
const contentOf = (locale: Locale) =>
    collect([
        homes[locale],
        texts[locale],
        content.menus.filter(menu => menu.locale === locale),
        content.taxonomies.filter(taxonomy => taxonomy.locale === locale)
    ]);
// 每种语言的页面都会列出四种语言的名称；▶ 是播放按钮
const shared = collect([brandName, icp.number, localeInfo, "▶"]);
// 标题拉丁字体覆盖基本拉丁与常用标点
const latin =
    Array.from({ length: 0x7e - 0x20 + 1 }, (_, index) => String.fromCodePoint(0x20 + index)).join("") +
    " ©®°±·×÷é’‘“”–—…•→←↗↑↓€¥";

const sc = wideChars([...collect([zhHans, en]), ...contentOf("zh-Hans"), ...contentOf("en"), ...shared]);
const tc = wideChars([...collect(zhHant), ...contentOf("zh-Hant"), ...shared]);
const jp = wideChars([...collect(ja), ...contentOf("ja"), ...shared]);

// 中文各两档：700 用于标题与强调，400 用于正文
export const plan = {
    "anton.woff2": { source: sources.anton, text: latin, axes: undefined },
    "inter.woff2": { source: sources.inter, text: latin, axes: { opsz: 14, wght: { min: 400, max: 700 } } },
    "sc-700.woff2": { source: sources.notoSC, text: sc, axes: { wght: 700 } },
    "sc-400.woff2": { source: sources.notoSC, text: sc, axes: { wght: 400 } },
    "tc-700.woff2": { source: sources.notoTC, text: tc, axes: { wght: 700 } },
    "tc-400.woff2": { source: sources.notoTC, text: tc, axes: { wght: 400 } },
    "jp-700.woff2": { source: sources.notoJP, text: jp, axes: { wght: 700 } },
    "jp-400.woff2": { source: sources.notoJP, text: jp, axes: { wght: 400 } }
};

async function main() {
    await rm(outDir, { recursive: true, force: true });
    await mkdir(join(outDir, "licenses"), { recursive: true });
    const manifest: Record<string, string> = {};
    for (const [name, item] of Object.entries(plan)) {
        const input = await fetchSource(item.source);
        const output = await subsetFont(input, item.text, {
            targetFormat: "woff2",
            ...(item.axes ? { variationAxes: item.axes } : {})
        });
        await writeFile(join(outDir, name), output);
        manifest[name] = item.text;
        console.log(`${name}：${[...item.text].length} 字，${(output.length / 1024).toFixed(1)} KB`);
    }
    for (const license of [sources.antonLicense, sources.interLicense, sources.notoLicense]) {
        await fetchSource(license);
        await copyFile(join(cacheDir, license.file), join(outDir, "licenses", license.file));
    }
    await writeFile(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 4) + "\n");
}

if (import.meta.main) await main();
