// 「使用说明」页的内容。写到的按钮和菜单用后台里实际的名称，改了那边的叫法，这里要一起改
import { t } from "./strings";

export interface Chapter {
    id: string;
    title: string;
    // 去做这件事的地方
    links: { label: string; href: string }[];
    steps: string[];
    // 容易忽略的几点
    notes?: string[];
}

const admin = "/_emdash/admin";
const plugin = `${admin}/plugins/review`;

const zh: Chapter[] = [
    {
        id: "pages",
        title: "修改页面",
        links: [{ label: "页面", href: `${admin}/content/pages` }],
        steps: [
            "打开网站上要改的那一页，点左下角的「编辑此页」。也可以在后台的「页面」里点「在页面上编辑」。",
            "点页面上的文字或图片，在右侧修改，左侧立即显示效果。上方可以切换语言，以及电脑和手机的宽度。",
            "区块可以添加、复制、上移、下移和删除。",
            "改动自动存为草稿，网站不变。确认后点「发布」；需要先审核的同事点「提交审核」。"
        ],
        notes: [
            "每种语言是单独的一份。改完简体中文，再切换到另外三种语言修改。没有跟着改的会列在「搜索与 AI」里。",
            "暂时没有资料的项目可以空着，网站上不显示，填写后就会出现。",
            "联系方式只需要改首页的「合作洽谈」，其他页面会一起更新。"
        ]
    },
    {
        id: "articles",
        title: "写文章",
        links: [{ label: "文章", href: `${admin}/content/posts` }],
        steps: [
            "在「文章」里点「添加新内容」，填写标题、摘要、封面和正文。",
            "在右侧填写「URL 标识」，用小写英文和连字符，例如 film-festival-award。它会出现在网址里。",
            "点「保存草稿」，用「预览」检查，再点「发布」，或者设定时间定时发布。",
            "其他语言的版本在右侧「翻译」里创建。"
        ],
        notes: ["文章列表的地址是 /articles。发布第一篇文章后，可以在「菜单」里把它加进顶栏导航。"]
    },
    {
        id: "media",
        title: "图片和视频",
        links: [{ label: "媒体", href: `${admin}/media` }],
        steps: [
            "上传原图即可，网站会按访客的屏幕提供合适的大小。单个文件不超过 300 MB。",
            "填写「替代文本」，说明图里是什么。看不到图的访客、搜索引擎和 AI 靠它理解图片。",
            "同一张图用在多处时，在「媒体」里打开它，点「替换图片」，用到它的地方会一起更新。"
        ],
        notes: [
            "分享到微信、领英时显示的图，默认取这一页的第一张横图。要单独指定，在编辑页右侧的「SEO」里选「OG 图片」。"
        ]
    },
    {
        id: "review",
        title: "审核",
        links: [{ label: t.review, href: `${plugin}/submissions` }],
        steps: [
            "提交的同事写一句改了什么，点「提交审核」。",
            "审核的同事在「审核」页逐处对照改前和改后，去掉不需要的，再选择通过、定时上线或退回。",
            "退回时写明原因。提交的同事会在仪表板看到，修改后可以重新提交。"
        ],
        notes: [
            "哪些同事的改动需要先审核，由管理员在「审核」页的「谁要先审核」里设置。",
            "有改动等待审核时可以通知企业微信群，由管理员在「审核」页的「企业微信通知」里设置。"
        ]
    },
    {
        id: "undo",
        title: "撤回与恢复",
        links: [{ label: t.activity, href: `${plugin}/activity` }],
        steps: [
            "还没有发布的改动：点「放弃草稿」，回到网站现在的样子。",
            "已经发布的改动：在编辑页右侧的「修订版本」里选择较早的版本恢复，检查后再发布。",
            "误删的内容：在「页面」或「文章」的「回收站」里恢复。"
        ],
        notes: ["「操作记录」列出每次修改、提交和发布是谁在什么时候做的，包括 AI 代理。"]
    },
    {
        id: "address",
        title: "网址与导航",
        links: [{ label: "菜单", href: `${admin}/menus` }],
        steps: [
            "修改「URL 标识」并发布后，旧地址会自动跳转到新地址，已经分享出去的链接仍然可用。",
            "顶栏导航在「菜单」里修改，四种语言分别设置。"
        ],
        notes: ["首页的标识固定为 home，不能修改、下线或删除。"]
    },
    {
        id: "search",
        title: "搜索引擎与 AI",
        links: [
            { label: t.search, href: `${plugin}/search` },
            { label: t.visits, href: `${plugin}/visits` }
        ],
        steps: [
            "「搜索与 AI」列出每一页需要处理的地方，点右侧的语言直接去修改。",
            "标题写明这一页讲什么，不超过 30 个汉字；描述用一两句话概括，不超过 80 个汉字。",
            "常见问题的回答写成完整的句子，单独引用时也能看懂。",
            "「访问统计」可以看到访客从哪些搜索引擎、AI 应用和网站过来，以及哪些 AI 读过网站。"
        ],
        notes: [
            "内容发布或下线后，网站会自动告诉必应和百度，结果在「搜索与 AI」的「推送给搜索引擎」里。百度需要管理员先设置一次。",
            "是否被搜索引擎或 AI 收录、引用，由对方决定。这里能做的是让内容容易被找到和读懂。"
        ]
    },
    {
        id: "agents",
        title: "让 AI 代理修改",
        links: [{ label: t.agents, href: `${plugin}/agents` }],
        steps: [
            "在「代理」页复制连接地址，添加到 Claude 等支持 MCP 的应用，用出圈账号授权。",
            "直接说明要改什么，例如「把首页的收藏数改成 700 万」，或者「根据这份新闻稿写一篇文章，四种语言都要」。",
            "代理完成后会提交审核，在「审核」页确认后上线。"
        ],
        notes: ["代理默认只能起草，不能直接改动网站。管理员可以在「代理」页放开某个代理，或断开不再使用的代理。"]
    },
    {
        id: "people",
        title: "同事与权限",
        links: [{ label: "用户", href: `${admin}/users` }],
        steps: [
            "管理员在「用户」里点「邀请用户」，填写邮箱并选择角色，再把生成的邀请链接发给对方。",
            "对方打开链接，用出圈账号登录后就能使用后台。"
        ],
        notes: [
            "贡献者写自己的文章，不能发布；作者可以发布自己的文章；编辑可以修改和发布全部页面与文章；管理员还可以管理同事、代理和站点设置。"
        ]
    },
    {
        id: "developer",
        title: "需要开发处理的内容",
        links: [],
        steps: ["按钮和提示等界面文字、公司名称、备案号、区块的样式，以及新的区块类型，不在后台里，需要由开发修改。"]
    }
];

const en: Chapter[] = [
    {
        id: "pages",
        title: "Edit a page",
        links: [{ label: "Pages", href: `${admin}/content/pages` }],
        steps: [
            "Open the page on the website and select “Edit this page” in the lower left corner. You can also select “Edit on the page” in the Pages list.",
            "Select any text or image on the page and edit it on the right. The page on the left updates right away. Use the top bar to switch language, or between desktop and phone width.",
            "Blocks can be added, duplicated, moved up or down, and removed.",
            "Changes are saved as a draft and the website stays the same. When you are ready, select “Publish”. If your changes need review, select “Submit for review”."
        ],
        notes: [
            "Each language is a separate version. After editing Simplified Chinese, switch to the other three. Versions that fell behind are listed under Search and AI.",
            "Items you have no information for can stay empty. They do not appear on the website until you fill them in.",
            "Contact details only need to be changed in the contact block of the home page. Other pages follow."
        ]
    },
    {
        id: "articles",
        title: "Write an article",
        links: [{ label: "Articles", href: `${admin}/content/posts` }],
        steps: [
            "In the Articles list, select “Add New”. Fill in the title, summary, cover and body.",
            "Set the slug on the right in lowercase letters and hyphens, for example film-festival-award. It becomes part of the address.",
            "Save the draft and check it with “Preview”. Then publish it, or schedule it for later.",
            "Create the other languages under “Translations” on the right."
        ],
        notes: [
            "The article list is at /articles. After the first article is published, you can add it to the top navigation under Menus."
        ]
    },
    {
        id: "media",
        title: "Images and videos",
        links: [{ label: "Media", href: `${admin}/media` }],
        steps: [
            "Upload the original image. The website serves a suitable size for each screen. A file can be up to 300 MB.",
            "Fill in the alt text to say what the image shows. Visitors who cannot see the image, search engines and AI rely on it.",
            "If an image is used in several places, open it in Media and replace it there. Every place that uses it is updated."
        ],
        notes: [
            "The image shown when a page is shared is the first landscape image on that page. To choose another one, set the OG image under SEO on the right side of the editor."
        ]
    },
    {
        id: "review",
        title: "Review",
        links: [{ label: t.review, href: `${plugin}/submissions` }],
        steps: [
            "The author writes a short note about the change and selects “Submit for review”.",
            "The reviewer compares each change before and after on the Review page, drops what is not needed, then approves, schedules or returns it.",
            "Give a reason when returning a submission. The author sees it on the dashboard and can submit again."
        ],
        notes: [
            "Administrators choose whose changes need review on the Review page.",
            "A WeCom group can be notified when changes are waiting for review. An administrator sets this up under “WeCom notifications” on the Review page."
        ]
    },
    {
        id: "undo",
        title: "Undo and restore",
        links: [{ label: t.activity, href: `${plugin}/activity` }],
        steps: [
            "Not published yet: select “Discard draft” to go back to what is on the website.",
            "Already published: restore an earlier version under “Revisions” on the right side of the editor, check it, then publish.",
            "Deleted by mistake: restore it from the trash in the Pages or Articles list."
        ],
        notes: ["Activity lists who changed, submitted and published what, and when, including AI agents."]
    },
    {
        id: "address",
        title: "Addresses and navigation",
        links: [{ label: "Menus", href: `${admin}/menus` }],
        steps: [
            "When you change the slug and publish, the old address redirects to the new one, so links that were shared keep working.",
            "Edit the top navigation under Menus, separately for each language."
        ],
        notes: ["The slug of the home page is always home. The home page cannot be renamed, unpublished or deleted."]
    },
    {
        id: "search",
        title: "Search engines and AI",
        links: [
            { label: t.search, href: `${plugin}/search` },
            { label: t.visits, href: `${plugin}/visits` }
        ],
        steps: [
            "Search and AI lists what needs attention on each page. Select a language on the right to edit that version.",
            "Say what the page is about in the title, within 60 letters. Sum it up in one or two sentences in the description, within 160 letters.",
            "Write FAQ answers in full sentences, so they make sense when quoted on their own.",
            "Traffic shows which search engines, AI apps and websites people come from, and which AI crawlers have read the website."
        ],
        notes: [
            "After content is published or taken down, the website tells Bing and Baidu. See the result under “Submit to search engines” on the Search and AI page. Baidu needs to be set up once by an administrator.",
            "Search engines and AI decide what they index and quote. What you can do here is make the content easy to find and understand."
        ]
    },
    {
        id: "agents",
        title: "Let an AI agent make changes",
        links: [{ label: t.agents, href: `${plugin}/agents` }],
        steps: [
            "Copy the address on the Agents page, add it to an app that supports MCP, such as Claude, and sign in with 出圈账号.",
            "Say what you want changed, for example “Change the number of saves on the home page to 7 million” or “Write an article from this press release in all four languages”.",
            "The agent submits its changes for review. They go live after someone approves them on the Review page."
        ],
        notes: [
            "By default an agent can only draft and cannot change the website directly. On the Agents page, an administrator can allow an agent to publish, or disconnect one that is no longer used."
        ]
    },
    {
        id: "people",
        title: "Colleagues and permissions",
        links: [{ label: "Users", href: `${admin}/users` }],
        steps: [
            "An administrator selects “Invite User” under Users, enters an email address, chooses a role, and sends the invite link to the colleague.",
            "The colleague opens the link and signs in with 出圈账号."
        ],
        notes: [
            "Contributors write their own articles but cannot publish. Authors can publish their own articles. Editors can edit and publish all pages and articles. Administrators can also manage colleagues, agents and site settings."
        ]
    },
    {
        id: "developer",
        title: "What needs a developer",
        links: [],
        steps: [
            "Interface text such as buttons and hints, the company name, the ICP number, the look of blocks, and new block types are not in the admin. A developer has to change them."
        ]
    }
];

export const guide = { zh, en };
