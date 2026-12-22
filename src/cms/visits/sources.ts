// 访客从哪里来、哪些爬虫来过。只按网址和浏览器标识认名字，不记录任何能认出某个人的信息
export type SourceKind = "ai" | "search" | "social";

// 名字写成 [中文, 英文]；两种一样的写一个
const known: { id: string; kind: SourceKind; name: string | [string, string]; host: RegExp }[] = [
    { id: "chatgpt", kind: "ai", name: "ChatGPT", host: /(^|\.)(chatgpt|chat\.openai)\.com$/ },
    { id: "claude", kind: "ai", name: "Claude", host: /(^|\.)claude\.ai$/ },
    { id: "perplexity", kind: "ai", name: "Perplexity", host: /(^|\.)perplexity\.ai$/ },
    { id: "gemini", kind: "ai", name: "Gemini", host: /^gemini\.google\.com$/ },
    { id: "copilot", kind: "ai", name: "Copilot", host: /^copilot\.(microsoft|cloud\.microsoft)(\.com)?$/ },
    { id: "grok", kind: "ai", name: "Grok", host: /(^|\.)grok\.com$/ },
    { id: "doubao", kind: "ai", name: ["豆包", "Doubao"], host: /(^|\.)doubao\.com$/ },
    { id: "deepseek", kind: "ai", name: "DeepSeek", host: /(^|\.)deepseek\.com$/ },
    { id: "yuanbao", kind: "ai", name: ["元宝", "Yuanbao"], host: /^yuanbao\.tencent\.com$/ },
    { id: "kimi", kind: "ai", name: "Kimi", host: /(^|\.)(kimi\.com|kimi\.moonshot\.cn)$/ },
    { id: "qwen", kind: "ai", name: ["千问", "Qwen"], host: /(^|\.)(tongyi\.com|qianwen\.com|tongyi\.aliyun\.com)$/ },
    { id: "wenxin", kind: "ai", name: ["文心", "Ernie"], host: /^(yiyan|chat|wenxin)\.baidu\.com$/ },
    { id: "metaso", kind: "ai", name: ["秘塔", "Metaso"], host: /(^|\.)metaso\.cn$/ },
    { id: "baidu", kind: "search", name: ["百度", "Baidu"], host: /(^|\.)baidu\.com$/ },
    { id: "bing", kind: "search", name: ["必应", "Bing"], host: /(^|\.)bing\.com$/ },
    { id: "google", kind: "search", name: "Google", host: /(^|\.)google\.[a-z.]{2,6}$/ },
    { id: "so", kind: "search", name: ["360 搜索", "360 Search"], host: /(^|\.)so\.com$/ },
    { id: "sogou", kind: "search", name: ["搜狗", "Sogou"], host: /(^|\.)sogou\.com$/ },
    { id: "shenma", kind: "search", name: ["神马", "Shenma"], host: /(^|\.)sm\.cn$/ },
    { id: "duckduckgo", kind: "search", name: "DuckDuckGo", host: /(^|\.)duckduckgo\.com$/ },
    { id: "yahoo", kind: "search", name: "Yahoo", host: /(^|\.)yahoo\.(com|co\.jp)$/ },
    { id: "wechat", kind: "social", name: ["微信", "WeChat"], host: /(^|\.)(weixin|wx)\.qq\.com$/ },
    { id: "weibo", kind: "social", name: ["微博", "Weibo"], host: /(^|\.)(weibo\.(com|cn)|t\.cn)$/ },
    { id: "xiaohongshu", kind: "social", name: ["小红书", "Xiaohongshu"], host: /(^|\.)(xiaohongshu|xhslink)\.com$/ },
    { id: "douyin", kind: "social", name: ["抖音", "Douyin"], host: /(^|\.)(douyin|iesdouyin)\.com$/ },
    { id: "bilibili", kind: "social", name: ["哔哩哔哩", "Bilibili"], host: /(^|\.)(bilibili\.com|b23\.tv)$/ },
    { id: "zhihu", kind: "social", name: ["知乎", "Zhihu"], host: /(^|\.)zhihu\.com$/ },
    { id: "linkedin", kind: "social", name: "LinkedIn", host: /(^|\.)(linkedin\.com|lnkd\.in)$/ },
    { id: "x", kind: "social", name: "X", host: /^(t\.co|x\.com|twitter\.com)$/ },
    { id: "facebook", kind: "social", name: "Facebook", host: /(^|\.)facebook\.com$/ },
    { id: "youtube", kind: "social", name: "YouTube", host: /(^|\.)youtube\.com$/ }
];

/** 直接输入网址、从书签或应用里打开的，浏览器不说从哪里来 */
export const direct = "direct";

const hostOf = (value: string) => {
    // ChatGPT 等会在链接后面写 utm_source=chatgpt.com，只有域名没有协议
    const url = /^[a-z]+:\/\//.test(value) ? value : `https://${value}`;
    return URL.canParse(url) ? new URL(url).hostname.toLowerCase().replace(/^www\./, "") : "";
};

export interface Arrival {
    referrer: string;
    // 地址里的 utm_source，比来源网址可靠：从应用里点开的链接常常没有来源网址
    campaign: string;
    userAgent: string;
}

/** 返回名单里的名字、网站域名，或者 direct */
export function sourceOf({ referrer, campaign, userAgent }: Arrival): string {
    for (const host of [hostOf(campaign), hostOf(referrer)]) {
        const match = host && known.find(item => item.host.test(host));
        if (match) return match.id;
    }
    // 微信里打开的链接不带来源
    if (!referrer && /MicroMessenger/i.test(userAgent)) return "wechat";
    const host = hostOf(referrer);
    return /^[a-z0-9.-]{3,100}$/.test(host) ? host : direct;
}

export const aiSources = known.filter(({ kind }) => kind === "ai").map(({ id }) => id);

export function describeSource(id: string, chinese: boolean): { name: string; kind: SourceKind | "site" | "direct" } {
    if (id === direct) return { name: "", kind: "direct" };
    const source = known.find(item => item.id === id);
    if (!source) return { name: id, kind: "site" };
    const { name, kind } = source;
    return { name: typeof name === "string" ? name : name[chinese ? 0 : 1], kind };
}

// 名称是它们在浏览器标识里自报的，谁都能冒充，所以只当参考
const robots = {
    ai: [
        "OAI-SearchBot",
        "ChatGPT-User",
        "GPTBot",
        "Claude-SearchBot",
        "Claude-User",
        "ClaudeBot",
        "PerplexityBot",
        "Perplexity-User",
        "MistralAI-User",
        "DuckAssistBot",
        "meta-externalagent",
        "Amazonbot",
        "Bytespider",
        "CCBot"
    ],
    search: [
        "Googlebot",
        "bingbot",
        "Baiduspider",
        "360Spider",
        "Sogou web spider",
        "YisouSpider",
        "PetalBot",
        "Applebot",
        "YandexBot",
        "DuckDuckBot"
    ]
};

export const robotKinds = ["ai", "search"] as const;
export const robotKind = (name: string) => (robots.ai.includes(name) ? "ai" : "search");

export function robotOf(userAgent: string): string | undefined {
    const lower = userAgent.toLowerCase();
    return [...robots.ai, ...robots.search].find(name => lower.includes(name.toLowerCase()));
}

/** 名单以外的爬虫和自动化工具。只用来不把它们算成访客 */
export const isRobot = (userAgent: string) =>
    !userAgent || /bot|crawl|spider|headless|lighthouse|preview|python|curl|wget/i.test(userAgent);
