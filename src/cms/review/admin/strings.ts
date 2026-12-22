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
        publish: ["可直接发布", "起草的全部，加上发布、定时、下线，以及修改导航、分类和站点设置。只有管理员能放开。"]
    },
    levelsTitle: "三个级别",
    never: "任何级别都不能改内容结构、管理账号或彻底删除内容。",
    allowPublish: (name: string) => `允许「${name}」直接发布？`,
    allowPublishHint: "它的改动会直接出现在网站上，不再经过审核。",
    allow: "允许",
    disconnect: "断开",
    disconnectTitle: (name: string) => `断开「${name}」？`,
    disconnectHint: "它会立刻失去访问权限。已经写好的草稿和提交会保留。"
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
            "Everything in Draft, plus publishing, scheduling, unpublishing, and changing menus, categories and site settings. Only administrators can grant it."
        ]
    },
    levelsTitle: "Three levels",
    never: "No level can change the content structure, manage accounts or delete content permanently.",
    allowPublish: name => `Let “${name}” publish directly?`,
    allowPublishHint: "Its changes will appear on the site without review.",
    allow: "Allow",
    disconnect: "Disconnect",
    disconnectTitle: name => `Disconnect “${name}”?`,
    disconnectHint: "It loses access immediately. Existing drafts and submissions stay."
};

// 后台把当前语言写在 <html lang> 上，换语言会重新加载页面
export const locale = document.documentElement.lang || "zh-CN";
export const t = locale.startsWith("zh") ? zh : en;

const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
const steps = [
    ["minute", 60, 60],
    ["hour", 3600, 24],
    ["day", 86400, 7]
] as const;

export const formatTime = (value: string) => dateTime.format(new Date(value));

/** 一周内说「3 小时前」，更早的写日期 */
export function ago(value: string): string {
    const seconds = (new Date(value).getTime() - Date.now()) / 1000;
    for (const [unit, size, limit] of steps)
        if (Math.abs(seconds) < size * limit) return relative.format(Math.trunc(seconds / size), unit);
    return formatTime(value);
}
