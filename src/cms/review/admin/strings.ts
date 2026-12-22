import type { Action } from "../../activity";

// 中文夹着英文名字时两边留空格
const spaced = (name: string) => (/[\u2e80-\uffff]/.test(name) ? name : ` ${name} `);

const zh = {
    review: "审核",
    reviewHint: "逐处确认同事与代理提交的改动，通过后上线。",
    pending: "待处理",
    done: "已处理",
    nothingPending: "没有等待审核的改动。",
    nothingDone: "还没有处理过的提交。",
    choose: "从左边选一次提交查看改动。",
    failed: "没有加载成功。",
    errors: {
        CONFLICT: "打开之后内容又有改动，已经换成最新的，请再看一遍。",
        ENTRY_LOCKED: "有同事正在编辑器里改这篇内容，等对方改完再处理。"
    },
    past: "上线时间要晚于现在。",
    retry: "重试",
    back: "返回列表",
    via: (agent: string, name: string) => `${agent} · 由${spaced(name)}授权`,
    entries: (count: number) => `${count} 篇`,
    newEntry: "新内容",
    preview: "预览草稿",
    edit: "在编辑器中打开",
    changedSince: "提交之后草稿又有改动，下面是最新的内容。",
    noChanges: "草稿和线上一样，没有要上线的改动。",
    gone: "这篇内容已经删除。",
    before: "改前",
    after: "改后",
    empty: "空",
    added: "新增区块",
    removed: "删除区块",
    order: "区块顺序",
    basics: "基本信息",
    unchanged: (count: number) => `${count} 段没有改动`,
    drop: "不要这处",
    keep: "恢复这处",
    dropped: "不会上线",
    returnBack: "退回修改",
    schedule: "定时上线",
    approve: (count: number) => (count > 1 ? `通过并上线 ${count} 篇` : "通过并上线"),
    changes: (count: number, dropped: number) => `${count} 处改动${dropped ? `，去掉 ${dropped} 处` : ""}`,
    working: "正在处理…",
    allDropped: "每一处都去掉了。不需要这次改动的话，请退回。",
    reason: "退回原因",
    reasonHint: "提交的人或代理会看到，据此修改后再提交。",
    time: "上线时间",
    timeHint: "到时间自动上线，之前可以在编辑器里取消。",
    cancel: "取消",
    confirmReturn: "退回",
    confirmSchedule: "确定",
    waiting: "等有发布权限的同事处理。",
    withdraw: "撤回提交",
    status: { pending: "待审核", approved: "已通过", returned: "已退回", withdrawn: "已撤回" },
    scheduled: (time: string) => `定时 ${time} 上线`,
    decidedBy: (name: string) => `由${spaced(name)}处理`,
    submit: "提交审核",
    submitHint: "写一句改了什么，方便审核的同事。",
    submitPlaceholder: "例如：换了首页第二部短片，收藏数改成 700 万",
    submitNote: "说明",
    submitWith: "一起提交",
    submitNothing: "没有还没上线的改动。改完自动保存后，可以在这里提交审核。",
    submitAgain: "用现在的草稿重新提交",
    submitOwn: "你也可以直接点上面的「发布」。",
    waitingSince: (name: string, time: string) => `${spaced(name).trim()} ${time}提交，等同事审核。`,
    waitingChanged: "提交之后又改过。审核的同事看到的是最新的内容。",
    returnedBy: (name: string) => `${spaced(name).trim()}退回了这次提交：`,
    openReview: "去审核",
    widgetNothing: "没有等待审核的改动。",
    widgetWaiting: (count: number) => `${count} 次提交等待审核`,
    widgetReturned: "退回给你修改的",
    widgetMine: "你提交的，等同事审核",
    widgetAll: "查看全部",
    members: "谁要先审核",
    membersHint: "打开后，这位同事能改的和原来一样，但改动要由别人通过后才上线，也不能改导航、站点设置和分类。",
    membersEmpty: "还没有邀请作者或编辑。在「用户」里邀请同事后，可以在这里设置。",
    membersInvite: "邀请同事",
    memberSwitch: (name: string) => `${spaced(name).trim()}的改动要先审核`,
    close: "关闭",
    roles: { 10: "订阅者", 20: "投稿者", 30: "作者", 40: "编辑", 50: "管理员" } as Record<number, string>,
    activity: "操作记录",
    activityHint: "谁在什么时候改了、提交了、发布了什么。",
    activityNothing: "还没有记录。",
    activityMore: "再往前",
    activityEveryone: "所有人",
    activityWho: "谁",
    activityKind: "做了什么",
    activityKinds: {
        all: "全部操作",
        publish: "上线与下线",
        review: "审核",
        edit: "起草",
        media: "媒体",
        site: "导航与设置",
        people: "同事与代理"
    },
    automatic: "到时间自动",
    today: "今天",
    yesterday: "昨天",
    byAgent: (agent: string) => `用${spaced(agent || "代理")}`,
    did: {
        create: "新建了",
        save: "修改了草稿",
        seo: "修改了搜索设置，立即生效",
        submit: "提交审核",
        withdraw: "撤回提交",
        return: "退回了",
        publish: "发布了",
        schedule: "设了定时上线",
        unschedule: "取消了定时上线",
        unpublish: "下线了",
        trash: "移到回收站",
        restore: "从回收站恢复了",
        delete: "彻底删除了",
        "media-add": "上传了",
        "media-edit": "修改了文件信息",
        "media-replace": "替换了文件",
        "media-remove": "删除了文件",
        menu: "修改了导航",
        terms: "修改了分类或标签",
        redirect: "修改了地址跳转",
        crawlers: "修改了 AI 爬虫开关",
        settings: "修改了站点设置",
        "member-invite": "邀请了同事",
        "member-edit": "修改了同事的资料或角色",
        "member-review": "修改了谁要先审核",
        "member-disable": "停用了",
        "member-enable": "恢复了",
        "agent-connect": "接入了代理",
        "agent-level": "修改了代理的级别",
        "agent-revoke": "断开了代理"
    } satisfies Record<Action, string>,
    blockedNow: (names: string) => (names ? `现在不让访问：${names}` : "现在全部允许"),
    reviewOn: "改动要先审核",
    reviewOff: "可以直接发布",
    agents: "代理",
    agentsHint: "让支持 MCP 的 AI 代理读取和修改官网内容。",
    address: "连接地址",
    addressHint: "每个人用自己的后台账号授权，代理能做的不会超过这个账号。",
    copy: "复制",
    copied: "已复制",
    steps: [
        "在代理里添加自定义连接器（MCP），例如在 claude.ai/customize/connectors 点「Add → Add custom connector」。",
        "粘贴上面的地址，登录方式选 OAuth，保存。",
        "在弹出的页面用出圈账号登录，确认允许它做什么。",
        "新建对话，直接说要改什么，例如「把首页的收藏数改成 700 万」。"
    ],
    connected: "已接入的代理",
    nobody: "还没有接入的代理。",
    unnamed: "未命名的代理",
    owner: (name: string) => `由${spaced(name)}授权`,
    lastUsed: (time: string) => `最近使用 ${time}`,
    neverUsed: "还没用过",
    level: "级别",
    levels: {
        read: ["只读", "查看页面、文章、媒体和历史版本。"],
        draft: ["起草", "改文字、换图、调整区块、写文章，提交审核。线上网站不变，同事通过后才上线。"],
        publish: [
            "可直接发布",
            "起草的全部，加上发布、定时、下线，以及修改导航、分类、站点设置和 AI 爬虫开关。只有管理员能放开。"
        ]
    },
    levelsTitle: "三个级别",
    never: "任何级别都不能改内容结构、管理账号或彻底删除内容。",
    allowPublish: (name: string) => `允许「${name}」直接发布？`,
    allowPublishHint: "它的改动会直接出现在网站上，不再经过审核。",
    allow: "允许",
    disconnect: "断开",
    disconnectTitle: (name: string) => `断开「${name}」？`,
    disconnectHint: "它会立刻失去访问权限。已经写好的草稿和提交会保留。",
    search: "搜索与 AI",
    searchHint: "检查搜索引擎和 AI 读到的内容，决定哪些 AI 爬虫可以访问网站。",
    checks: "页面检查",
    checksHint: "只检查已经上线的内容，发布后刷新这一页就是最新结果。",
    checksDone: (count: number) => `${count} 篇内容都没有要处理的。`,
    checksRest: (count: number) => `其余 ${count} 篇没有要处理的。`,
    editIn: (title: string, language: string) => `编辑《${title}》的${language}版本`,
    issues: {
        noindex: () => "设成了不让搜索引擎收录",
        "description-missing": () => "没有描述，搜索结果里显示什么由搜索引擎自己挑",
        "title-long": (limit: number) =>
            `标题偏长，搜索结果里可能显示不全。建议不超过 ${limit / 2} 个汉字或 ${limit} 个字母`,
        "description-long": (limit: number) =>
            `描述偏长，搜索结果里可能显示不全。建议不超过 ${limit / 2} 个汉字或 ${limit} 个字母`,
        alt: (count: number) => `${count} 张图片没有替代文字`,
        unfilled: (items: string[]) => `还没填，网站上不显示：${items.join("、")}`,
        untranslated: (languages: string[]) => `还没有这些语言：${languages.join("、")}`,
        outdated: () => "简体中文后来改过文字，译文还没跟着改",
        "links-broken": (links: string[]) => `链接打不开：${links.join("、")}`,
        "links-moved": (links: { from: string; to: string }[]) =>
            `链接还是旧地址，建议直接换成新的：${links.map(({ from, to }) => `${from} 换成 ${to}`).join("、")}`,
        "title-duplicate": (titles: string[]) => `标题和别的页面一样，搜索引擎分不清：${titles.join("、")}`,
        "description-duplicate": (titles: string[]) => `描述和别的页面一样，建议各写各的：${titles.join("、")}`
    },
    crawlers: "AI 爬虫",
    crawlersHint: "关掉后，网站会在 robots.txt 里要求它不要访问。改动马上写进网站，对方一般要过一天左右才照做。",
    notIndexable: "这个网站是开发站，对所有爬虫都关着。这里的开关只在正式站起作用。",
    uses: {
        cite: ["用来搜索和引用", "有人向 AI 提问时，官网能作为来源出现，并附上链接。"],
        train: ["用来训练模型", "内容会进入训练数据，回答里通常不附来源。关掉不影响搜索和引用。"],
        unknown: ["没有说明用途", "字节跳动没有公布它抓取的内容用在哪里，可能和豆包有关。"]
    },
    crawlersNote:
        "Google、必应和百度的搜索爬虫始终允许，关掉会让网站从搜索结果里消失。DeepSeek、元宝等没有公布爬虫名称，无法单独控制。",
    block: (agent: string) => `不让 ${agent} 访问？`,
    blockHint: "对应的 AI 搜索会逐渐不再引用官网。重新打开后，恢复也需要时间。",
    blockConfirm: "不让访问",
    files: "给搜索引擎和 AI 看的文件",
    filesHint: "由已经上线的内容自动生成，不用维护。",
    fileList: {
        "sitemap.xml": "站点地图，列出全部页面和各语言版本",
        "robots.txt": "爬虫规则，由上面的开关生成",
        "llms.txt": "给 AI 的网站目录。Google 说明它的 AI 搜索不看这个文件，留给会读它的工具",
        "rss.xml": "文章订阅，发布新文章后订阅的人和聚合网站能收到"
    },
    visits: "访问统计",
    visitsHint: "网站有多少人看、从哪里来，以及哪些搜索引擎和 AI 读过内容。只累计次数，不记录访客的个人信息。",
    range: "时间范围",
    lastDays: (days: number) => `最近 ${days} 天`,
    totals: { views: "浏览量", visits: "来访次数", fromAi: "从 AI 应用来的", robots: "爬虫读取次数" },
    compared: (days: number, before: number, now: number) => {
        if (!before) return `前 ${days} 天没有`;
        if (now === before) return `和前 ${days} 天一样`;
        return `比前 ${days} 天${now > before ? "多" : "少"} ${formatPercent(Math.abs(now - before) / before)}`;
    },
    daily: "每天的浏览量",
    dailyLabel: (days: number) => `最近 ${days} 天每天的浏览量，按左右方向键逐天查看`,
    viewsOf: (count: number) => `浏览 ${formatNumber(count)}`,
    visitsOf: (count: number) => `来访 ${formatNumber(count)}`,
    asTable: "用表格查看",
    day: "日期",
    topPages: "看得最多的页面",
    topPagesHint: "四种语言分开计算。",
    articleList: "文章列表",
    sources: "从哪里来",
    sourcesHint: "从别的网站或应用点进来算一次来访。",
    direct: "直接打开",
    sourceKinds: {
        ai: "AI",
        search: "搜索引擎",
        social: "社交媒体",
        site: "其他网站",
        direct: "输入网址、书签，或对方没有说明来源"
    },
    robots: "来读过的爬虫",
    robotsHint: "名称由爬虫自己报，偶尔有人冒充，仅供参考。",
    pagesRead: (count: number) => `读过 ${count} 页`,
    noVisits: "这段时间还没有访问记录。",
    noRobots: "这段时间还没有爬虫来过。"
};

const en: typeof zh = {
    review: "Review",
    reviewHint: "Check each change from colleagues and agents before it goes live.",
    pending: "Pending",
    done: "Done",
    nothingPending: "Nothing is waiting for review.",
    nothingDone: "No submissions have been handled yet.",
    choose: "Select a submission to see its changes.",
    failed: "Could not load.",
    errors: {
        CONFLICT: "The content changed after you opened it. The latest version is shown now. Please check it again.",
        ENTRY_LOCKED: "A colleague is editing this entry. Try again when they finish."
    },
    past: "Choose a time in the future.",
    retry: "Retry",
    back: "Back to list",
    via: (agent, name) => `${agent} · authorized by ${name}`,
    entries: count => `${count} entries`,
    newEntry: "New",
    preview: "Preview draft",
    edit: "Open in editor",
    changedSince: "The draft changed after it was submitted. This is the latest version.",
    noChanges: "The draft matches the live version. There is nothing to publish.",
    gone: "This entry was deleted.",
    before: "Before",
    after: "After",
    empty: "Empty",
    added: "Block added",
    removed: "Block removed",
    order: "Block order",
    basics: "Basics",
    unchanged: count => `${count} unchanged paragraph${count > 1 ? "s" : ""}`,
    drop: "Leave out",
    keep: "Put back",
    dropped: "Will not go live",
    returnBack: "Return",
    schedule: "Schedule",
    approve: count => (count > 1 ? `Approve and publish ${count}` : "Approve and publish"),
    changes: (count, dropped) => `${count} change${count === 1 ? "" : "s"}${dropped ? `, ${dropped} left out` : ""}`,
    working: "Working…",
    allDropped: "Every change is left out. Return the submission if you do not need it.",
    reason: "Reason",
    reasonHint: "The author or agent sees this and can submit again.",
    time: "Publish at",
    timeHint: "It goes live automatically. You can cancel it in the editor before then.",
    cancel: "Cancel",
    confirmReturn: "Return",
    confirmSchedule: "Schedule",
    waiting: "Waiting for a colleague who can publish.",
    withdraw: "Withdraw",
    status: { pending: "Pending", approved: "Approved", returned: "Returned", withdrawn: "Withdrawn" },
    scheduled: time => `Goes live ${time}`,
    decidedBy: name => `Handled by ${name}`,
    submit: "Submit for review",
    submitHint: "Say what changed so the reviewer knows what to look for.",
    submitPlaceholder: "For example: replaced the second film on the home page",
    submitNote: "Note",
    submitWith: "Submit together",
    submitNothing: "Everything is live. After you edit and it saves, you can submit it here.",
    submitAgain: "Submit the current draft again",
    submitOwn: "You can also publish it yourself with the button above.",
    waitingSince: (name, time) => `Submitted by ${name} ${time}. Waiting for review.`,
    waitingChanged: "It changed after it was submitted. The reviewer sees the latest version.",
    returnedBy: name => `Returned by ${name}:`,
    openReview: "Review",
    widgetNothing: "Nothing is waiting for review.",
    widgetWaiting: count => `${count} submission${count > 1 ? "s" : ""} waiting for review`,
    widgetReturned: "Returned to you",
    widgetMine: "Yours, waiting for review",
    widgetAll: "See all",
    members: "Who needs review",
    membersHint:
        "When on, this person can edit as before, but a colleague must approve changes before they go live. Menus, settings and categories are off limits.",
    membersEmpty: "No authors or editors yet. Invite people under Users first.",
    membersInvite: "Invite people",
    memberSwitch: name => `Review changes from ${name}`,
    close: "Close",
    roles: { 10: "Subscriber", 20: "Contributor", 30: "Author", 40: "Editor", 50: "Administrator" },
    activity: "Activity",
    activityHint: "Who changed, submitted and published what, and when.",
    activityNothing: "Nothing here yet.",
    activityMore: "Earlier",
    activityEveryone: "Everyone",
    activityWho: "Who",
    activityKind: "What",
    activityKinds: {
        all: "Everything",
        publish: "Live changes",
        review: "Review",
        edit: "Drafts",
        media: "Media",
        site: "Menus and settings",
        people: "People and agents"
    },
    automatic: "Scheduled",
    today: "Today",
    yesterday: "Yesterday",
    byAgent: agent => `with ${agent || "an agent"}`,
    did: {
        create: "created",
        save: "edited the draft of",
        seo: "changed search settings (live at once) of",
        submit: "submitted",
        withdraw: "withdrew",
        return: "returned",
        publish: "published",
        schedule: "scheduled",
        unschedule: "cancelled the schedule of",
        unpublish: "took down",
        trash: "moved to trash",
        restore: "restored",
        delete: "permanently deleted",
        "media-add": "uploaded",
        "media-edit": "edited file details of",
        "media-replace": "replaced",
        "media-remove": "deleted the file",
        menu: "changed the menu",
        terms: "changed categories or tags",
        redirect: "changed redirects",
        crawlers: "changed AI crawler access",
        settings: "changed site settings",
        "member-invite": "invited someone",
        "member-edit": "changed the profile or role of",
        "member-review": "changed who needs review:",
        "member-disable": "disabled",
        "member-enable": "enabled",
        "agent-connect": "connected the agent",
        "agent-level": "changed the level of",
        "agent-revoke": "disconnected"
    },
    blockedNow: names => (names ? `Blocked now: ${names}` : "All allowed now"),
    reviewOn: "Needs review",
    reviewOff: "Can publish",
    agents: "Agents",
    agentsHint: "Let AI agents that support MCP read and edit the site.",
    address: "Connection address",
    addressHint: "Each person authorizes with their own account. An agent can never do more than that account.",
    copy: "Copy",
    copied: "Copied",
    steps: [
        "Add a custom connector (MCP) in your agent. In Claude: claude.ai/customize/connectors → Add → Add custom connector.",
        "Paste the address above, choose OAuth as the sign-in method, and save.",
        "Sign in on the page that opens and confirm what the agent may do.",
        "Start a chat and say what to change."
    ],
    connected: "Connected agents",
    nobody: "No agents are connected yet.",
    unnamed: "Unnamed agent",
    owner: name => `Authorized by ${name}`,
    lastUsed: time => `last used ${time}`,
    neverUsed: "never used",
    level: "Level",
    levels: {
        read: ["Read only", "View pages, articles, media and past versions."],
        draft: [
            "Draft",
            "Edit text and images, arrange blocks, write articles and submit for review. The live site stays the same until a colleague approves."
        ],
        publish: [
            "Publish",
            "Everything in Draft, plus publishing, scheduling, unpublishing, and changing menus, categories, site settings and AI crawlers. Only administrators can grant it."
        ]
    },
    levelsTitle: "Three levels",
    never: "No level can change the content structure, manage accounts or delete content permanently.",
    allowPublish: name => `Let “${name}” publish directly?`,
    allowPublishHint: "Its changes will appear on the site without review.",
    allow: "Allow",
    disconnect: "Disconnect",
    disconnectTitle: name => `Disconnect “${name}”?`,
    disconnectHint: "It loses access immediately. Existing drafts and submissions stay.",
    search: "Search and AI",
    searchHint: "Check what search engines and AI read, and choose which AI crawlers may visit.",
    checks: "Page checks",
    checksHint: "Only live content is checked. Refresh after publishing to see the latest result.",
    checksDone: count => `Nothing to fix in ${count} entries.`,
    checksRest: count => `Nothing to fix in the other ${count}.`,
    editIn: (title, language) => `Edit “${title}” in ${language}`,
    issues: {
        noindex: () => "Hidden from search engines",
        "description-missing": () => "No description. Search engines will pick their own text",
        "title-long": limit => `Long title. Results may cut it off after about ${limit} characters`,
        "description-long": limit => `Long description. Results may cut it off after about ${limit} characters`,
        alt: count => `${count} image${count > 1 ? "s" : ""} without alternative text`,
        unfilled: items => `Not filled in, so not shown on the site: ${items.join(", ")}`,
        untranslated: languages => `Not available in ${languages.join(", ")}`,
        outdated: () => "The Simplified Chinese text has changed since this translation",
        "links-broken": links => `Broken links: ${links.join(", ")}`,
        "links-moved": links =>
            `Links to old addresses: ${links.map(({ from, to }) => `${from} is now ${to}`).join(", ")}`,
        "title-duplicate": titles => `Same title as another page: ${titles.join(", ")}`,
        "description-duplicate": titles => `Same description as another page: ${titles.join(", ")}`
    },
    crawlers: "AI crawlers",
    crawlersHint:
        "Turning one off asks it in robots.txt to stay away. The site changes at once. Crawlers usually follow within about a day.",
    notIndexable: "This is the development site, closed to every crawler. These switches only matter on the live site.",
    uses: {
        cite: ["For search and citations", "When someone asks an AI, the site can appear as a source with a link."],
        train: [
            "For training models",
            "Content enters training data, usually without credit. Turning these off does not affect search or citations."
        ],
        unknown: ["Purpose not stated", "ByteDance has not said what it uses this for. It may be related to Doubao."]
    },
    crawlersNote:
        "Google, Bing and Baidu search crawlers are always allowed, because blocking them would remove the site from search. DeepSeek, Yuanbao and others have not published crawler names, so they cannot be controlled here.",
    block: agent => `Block ${agent}?`,
    blockHint: "Its AI search will gradually stop citing the site. Recovery also takes time after you turn it back on.",
    blockConfirm: "Block",
    files: "Files for search engines and AI",
    filesHint: "Generated from live content. Nothing to maintain.",
    fileList: {
        "sitemap.xml": "Every page and its language versions",
        "robots.txt": "Crawler rules, generated from the switches above",
        "llms.txt":
            "A site guide for AI. Google says its AI search does not use this file. It is here for tools that do",
        "rss.xml": "The article feed. Subscribers and aggregators pick up new articles from it"
    },
    visits: "Traffic",
    visitsHint:
        "How many people view the site, where they come from, and which search engines and AI have read it. Only counts are kept, nothing personal.",
    range: "Time range",
    lastDays: days => `Last ${days} days`,
    totals: { views: "Page views", visits: "Visits", fromAi: "From AI apps", robots: "Crawler reads" },
    compared: (days, before, now) => {
        if (!before) return `None in the previous ${days} days`;
        if (now === before) return `Same as the previous ${days} days`;
        return `${formatPercent(Math.abs(now - before) / before)} ${now > before ? "more" : "less"} than the previous ${days} days`;
    },
    daily: "Page views per day",
    dailyLabel: days => `Page views per day for the last ${days} days. Use the arrow keys to move between days`,
    viewsOf: count => `${formatNumber(count)} view${count === 1 ? "" : "s"}`,
    visitsOf: count => `${formatNumber(count)} visit${count === 1 ? "" : "s"}`,
    asTable: "Show as a table",
    day: "Date",
    topPages: "Most viewed pages",
    topPagesHint: "Each language is counted on its own.",
    articleList: "Article list",
    sources: "Where visits come from",
    sourcesHint: "Arriving from another site or app counts as one visit.",
    direct: "Opened directly",
    sourceKinds: {
        ai: "AI",
        search: "Search engine",
        social: "Social media",
        site: "Another site",
        direct: "Typed, bookmarked, or the source was not shared"
    },
    robots: "Crawlers that came by",
    robotsHint: "Crawlers state their own names, so treat this as a guide.",
    pagesRead: count => `${count} page${count === 1 ? "" : "s"} read`,
    noVisits: "No visits in this period yet.",
    noRobots: "No crawlers in this period yet."
};

// 后台把当前语言写在 <html lang> 上，换语言会重新加载页面
export const locale = document.documentElement.lang || "zh-CN";
export const chinese = locale.startsWith("zh");
export const t = chinese ? zh : en;

const number = new Intl.NumberFormat(locale);
const percent = new Intl.NumberFormat(locale, { style: "percent" });
export const formatNumber = (value: number) => number.format(value);
const formatPercent = (value: number) => percent.format(value);

// 传进来的是不带时间的日期，按 UTC 显示才不会差一天
const monthDay = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });
export const formatDay = (value: string) => monthDay.format(new Date(value));

const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
const steps = [
    ["minute", 60, 60],
    ["hour", 3600, 24],
    ["day", 86400, 7]
] as const;

export const formatTime = (value: string) => dateTime.format(new Date(value));

const time = new Intl.DateTimeFormat(locale, { timeStyle: "short", hourCycle: "h23" });
const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
export const timeOf = (value: string) => time.format(new Date(value));

/** 「今天」「昨天」，更早的写日期 */
export function dayOf(value: string): string {
    const day = date.format(new Date(value));
    if (day === date.format(new Date())) return t.today;
    return day === date.format(new Date(Date.now() - 86_400_000)) ? t.yesterday : day;
}

/** 一周内说「3 小时前」，更早的写日期 */
export function ago(value: string): string {
    const seconds = (new Date(value).getTime() - Date.now()) / 1000;
    for (const [unit, size, limit] of steps)
        if (Math.abs(seconds) < size * limit) return relative.format(Math.trunc(seconds / size), unit);
    return formatTime(value);
}
