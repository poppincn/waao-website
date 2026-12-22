// 外部代理能做什么（负责人 2026-12-22：默认起草，由人审核；个别代理可单独放开发布）。
// 只列允许的，没列的一律不行：EmDash 升级后多出来的工具，看过再加进来。

export const levels = ["read", "draft", "publish"] as const;
export type Level = (typeof levels)[number];

export const tools: Record<Level, readonly string[]> = {
    read: [
        "content_list",
        "content_get",
        "content_compare",
        "content_translations",
        "content_list_trashed",
        "revision_list",
        "schema_list_collections",
        "schema_get_collection",
        "schema_list_block_types",
        "schema_get_block_type",
        "media_list",
        "media_get",
        "taxonomy_list",
        "taxonomy_get",
        "taxonomy_list_terms",
        "taxonomy_term_translations",
        "menu_list",
        "menu_get",
        "menu_translations",
        "settings_get",
        "review__list",
        "review__activity",
        "review__search_checks",
        "review__visits"
    ],
    draft: [
        "content_create",
        "content_update",
        "content_duplicate",
        "content_discard_draft",
        "content_delete",
        "content_restore",
        "revision_restore",
        "media_upload",
        "media_create",
        // 没有文章的分类和标签不会出现在页面上
        "taxonomy_create_term",
        "review__submit",
        "review__withdraw"
    ],
    publish: [
        "content_publish",
        "content_unpublish",
        "content_schedule",
        "content_unschedule",
        "taxonomy_update_term",
        "taxonomy_delete_term",
        "menu_update",
        "menu_set_items",
        "media_update",
        "settings_update",
        "review__set_crawlers"
    ]
};

const rank = (level: Level) => levels.indexOf(level);
const levelOfTool = new Map(levels.flatMap(level => tools[level].map(tool => [tool, level] as const)));

export function allows(level: Level, tool: unknown): boolean {
    const needed = levelOfTool.get(String(tool));
    return needed !== undefined && rank(needed) <= rank(level);
}

export const canWrite = (level: Level) => rank(level) >= rank("draft");

// 这些工具改的是一篇已有的内容，起草的代理用之前要先看它是不是已经上线、有没有定时发布
export const entryTools = new Set(["content_update", "content_discard_draft", "content_delete", "revision_restore"]);

export interface EntryState {
    status: string;
    scheduledAt: string | null;
}

// 正文存成草稿，这几项没有草稿，保存就作用到线上
const liveKeys = { taxonomies: "分类和标签", seo: "SEO 设置", bylines: "署名", publishedAt: "发布日期" } as const;

/** 这次修改会不会绕过草稿、直接作用到线上。代理和要先审核的同事用同一套判断 */
export type Risk = "missing" | "scheduled" | "delete" | "hide" | { labels: string[]; keys: string[] };

export function riskOf(tool: string, args: Record<string, unknown>, entry: EntryState | undefined): Risk | null {
    if (!entryTools.has(tool)) return null;
    if (!entry) return "missing";
    if (entry.scheduledAt) return "scheduled";
    if (entry.status !== "published") return null;
    if (tool === "content_delete") return "delete";
    if (tool === "content_update" && args.status !== undefined) return "hide";
    const live = Object.entries(liveKeys).filter(([key]) => args[key] !== undefined);
    return live.length ? { keys: live.map(([key]) => key), labels: live.map(([, label]) => label) } : null;
}

const askColleague = "请让同事在后台处理，或由管理员在「代理」页把这个代理改成「可直接发布」。";

/**
 * 只改地址、不带 data 时，EmDash 跳过草稿直接改线上的地址，也就不会经过审核和发布时的检查，所以谁都不行。
 * 后台的编辑器每次都带着 data
 */
export const slugOnly = (tool: string, args: Record<string, unknown>): string | null =>
    tool === "content_update" && args.slug !== undefined && args.data === undefined
        ? "改 slug 时请同时带上 data（可以是空对象 {}），这样会先存成草稿；不带的话会直接改动线上的地址。"
        : null;

/** 不允许时返回说给代理听的原因，允许时返回 null */
export function refusal(level: Level, tool: unknown, args: Record<string, unknown>, entry?: EntryState): string | null {
    if (!allows(level, tool)) {
        const name = String(tool);
        if (!levelOfTool.has(name)) return `官网不向代理开放 ${name}。`;
        if (level === "read") return "这个代理只能读取内容，不能修改。";
        return /^content_(publish|schedule)$/.test(name)
            ? "这个代理只能起草。改完请用 review__submit 提交审核，同事通过后上线。"
            : `这个操作会直接改动线上网站，这个代理只能起草。${askColleague}`;
    }
    const skipsDraft = slugOnly(String(tool), args);
    if (skipsDraft) return skipsDraft;
    if (level !== "draft") return null;

    const status = tool === "content_create" || tool === "content_update" ? args.status : undefined;
    if (status !== undefined && status !== "draft")
        return "这个代理只能保存草稿。请去掉 status，改完用 review__submit 提交审核。";

    const risk = riskOf(String(tool), args, entry);
    switch (risk) {
        case null:
            return null;
        case "missing":
            return "没有找到这篇内容。";
        case "scheduled":
            return "这篇内容已经定时发布，现在改动会跟着一起上线。请让同事先在后台取消定时，再继续修改。";
        case "delete":
            return `这篇内容已经上线，删除会让它从网站上消失。${askColleague}`;
        case "hide":
            return `这篇内容已经上线，改成草稿会让它从网站上消失。${askColleague}`;
        default:
            return `这篇内容已经上线，${risk.labels.join("、")}没有草稿，保存就会作用到线上。请去掉 ${risk.keys.join("、")}，把要改的写进 review__submit 的说明，由同事修改。`;
    }
}

const rest = {
    read: /^\/_emdash\/api\/(content|media|schema|taxonomies|menus|revisions)(\/|$)/,
    // 大文件要先取直传地址、传完再确认；其余写操作都走 MCP
    write: /^\/_emdash\/api\/media(\/upload-url|\/[^/]+\/confirm)?$/
};

/** 代理令牌也能调后台接口，只留读取内容和上传文件 */
export function allowsRest(level: Level, method: string, pathname: string): boolean {
    if (method === "GET" || method === "HEAD") return rest.read.test(pathname);
    return method === "POST" && canWrite(level) && rest.write.test(pathname);
}

/** 连上 MCP 时告诉代理这个网站怎么改 */
export function instructions(level: Level): string {
    return [
        "这是哇奥文化官网的内容后台。",
        "内容只有两类：pages（页面，由 blocks 里的区块组成，首页的 slug 是 home）和 posts（文章）。两类的读取、修改和发布用同一组工具。",
        "每篇内容按语言各存一份：zh-Hans、zh-Hant、en、ja。用 content_translations 找到其他语言的版本；改了一种语言，要看其他语言是否也要改。",
        "修改前先用 content_get 取得 _rev，写入时带上。改区块时保留其他区块原有的 _key 和顺序。",
        level === "publish"
            ? "你可以直接发布。改完用 content_publish 上线，发布前确认用户同意。"
            : level === "draft"
              ? "你只能起草，线上网站不会变。改完用 review__submit 提交审核，同事通过后上线；用 review__list 查看结果，退回的会写明原因，改好再提交一次。"
              : "你只能读取，不能修改。"
    ].join("\n");
}
