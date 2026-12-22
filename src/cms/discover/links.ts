// 内容里指向本站的链接：打不打得开，是不是已经换了地址
import type { PortableTextBlock } from "emdash";
import type { PageBlock } from "../blocks";

export interface Known {
    /** 现在能打开的页面 */
    paths: ReadonlySet<string>;
    /** 旧地址跳到哪里 */
    redirects: ReadonlyMap<string, string>;
    site: string;
}

/** 区块和正文里的全部链接 */
export function linksOf(blocks: PageBlock[], content: PortableTextBlock[]): string[] {
    const found = new Set<string>();
    const walk = (value: unknown) => {
        if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === "object")
            for (const [key, item] of Object.entries(value)) {
                if (key === "href" && typeof item === "string" && item) found.add(item);
                else walk(item);
            }
    };
    walk(blocks.map(({ data }) => data));
    walk(content);
    return [...found];
}

// 后台的媒体文件、给搜索引擎的文件，以及文章分类页，不在页面清单里
const elsewhere = /^\/(_emdash|assets)\/|\.(xml|txt)$|\/articles\/category\//;

/** 有问题的链接。moved 是还能打开、但要多跳一次的，to 是新地址 */
export function brokenLinks(links: string[], { paths, redirects, site }: Known) {
    const broken: string[] = [];
    const moved: { from: string; to: string }[] = [];
    for (const link of links) {
        if (!URL.canParse(link, site)) {
            broken.push(link);
            continue;
        }
        const url = new URL(link, site);
        const path = decodeURI(url.pathname);
        if (url.origin !== new URL(site).origin || paths.has(path) || elsewhere.test(path)) continue;
        const to = redirects.get(path);
        if (to) moved.push({ from: link, to });
        else broken.push(link);
    }
    return { broken, moved };
}
