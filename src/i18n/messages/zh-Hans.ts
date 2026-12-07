// 简体中文是原文，其余三种语言按它的结构逐条翻译（结构一致由 locale-parity 测试把关）
const zhHans = {
    meta: {
        title: "哇奥文化 WAAO · AI 短剧创作与全球化发行",
        description: "广州哇奥文化有限公司，精品内容生态创领者，以 AI 工具平台、精品短剧创作和全球化发行为核心。",
        siteName: "哇奥文化"
    },
    a11y: {
        skip: "跳到正文",
        home: "哇奥文化首页",
        menu: "打开菜单",
        closeMenu: "关闭菜单",
        close: "关闭",
        previous: "上一张",
        next: "下一张",
        language: "切换语言",
        playFilm: "播放短片《{title}》",
        viewPoster: "查看海报《{title}》",
        viewPhoto: "查看照片：{title}"
    },
    cursor: {
        play: "播放",
        view: "查看",
        drag: "拖动"
    },
    nav: {
        works: "作品",
        platform: "平台",
        world: "世界观",
        team: "团队",
        contact: "合作洽谈"
    },
    hero: {
        name: "哇奥文化",
        kicker: "WAAO CULTURE · AI × FILMMAKING",
        pillars: ["AI 工具平台", "精品短剧创作", "全球化发行"],
        description: "以成熟影视经验与 AIGC 技术，连接精品短剧创作、AI 工具平台与全球化发行。",
        scroll: "向下滚动",
        films: [
            { code: "01 / CHINESE STORIES", title: "中式故事" },
            { code: "02 / GLOBAL DRAMA", title: "海外短剧" },
            { code: "03 / FANTASY", title: "奇幻世界" }
        ]
    },
    platform: {
        code: "PLATFORM",
        label: "自创 AI 视频平台",
        title: "用成熟影视工业化与 AIGC 技术，抢占全球微短剧增量市场。",
        body: "当前我们正处在 AI 内容产业爆发的奇点，哇奥文化以「AI 工具平台 + 精品短剧创作 + 全球化发行」为核心，用成熟影视工业化 + AIGC 技术降本增效。",
        facts: [
            {
                title: "中央戏剧学院 · 广州美术学院",
                text: "核心成员来自这两所院校，依托自建 AI 平台实现技术与创意融合。"
            },
            { title: "初心榜年度 AIGC 引领机构", text: "2025 年获评。" },
            { title: "登顶各大平台热搜", text: "作品获国家广播电视总局、央视等官方认可。" },
            { title: "头部企业合作方", text: "字节跳动、腾讯、华为等头部企业的合作方，参与全球影视项目开发。" }
        ],
        pillars: ["AI 工具平台", "精品短剧创作", "全球化发行"],
        workflow: ["自创 AI 视频平台：分镜与角色工作流", "自创 AI 视频平台：节点式制作流程"]
    },
    impact: {
        code: "IMPACT",
        label: "爆款案例",
        title: "流式连接的内容验证",
        lead: "从海外榜单到平台互动数据，案例以三组结果呈现增长路径。",
        cases: [
            {
                label: "上线播放量",
                value: "1.1",
                unit: "亿",
                note: "AI 仿真人剧海外排名榜 Top 1",
                stats: [],
                images: ["海外短剧榜单界面", "播放数据后台列表"]
            },
            {
                label: "平台累计播放",
                value: "3.6",
                unit: "亿",
                note: "",
                stats: [
                    { label: "点赞", value: "426 万" },
                    { label: "评论", value: "16.6 万" },
                    { label: "收藏", value: "50.6 万" },
                    { label: "转发", value: "247.8 万" }
                ],
                images: ["爆款案例 02 短视频互动界面"]
            },
            {
                label: "全网播放量",
                value: "1.2",
                unit: "亿",
                note: "",
                stats: [
                    { label: "点赞", value: "200 万" },
                    { label: "评论", value: "8 万" },
                    { label: "收藏", value: "12 万" },
                    { label: "转发", value: "15 万" }
                ],
                images: ["爆款案例 03 短视频互动界面"]
            }
        ]
    },
    journey: {
        code: "JOURNEY",
        label: "业务路径",
        title: "从团队起步，到内容、渠道与商业化三重验证",
        steps: [
            {
                code: "PRODUCTION",
                title: "AI 视频内容制作",
                text: "成熟的全链路创作团队",
                images: ["哇奥文化办公室与内容制作团队", "哇奥文化办公入口"]
            },
            {
                code: "VALIDATION",
                title: "内容验证",
                text: "IP 账号快速启动",
                images: ["宠物 IP 短视频作品及互动数据"]
            },
            {
                code: "DISTRIBUTION",
                title: "渠道拓展",
                text: "与 NetShort、TikTok、Dreamwave、腾讯 WeTV、华强方特、掌阅科技等建立合作",
                images: ["Stardust 短剧发行平台展示"]
            },
            {
                code: "GROWTH",
                title: "商业化扩展",
                text: "IP 长周期运营",
                images: ["多个持续运营的 IP 账号及平台数据"]
            }
        ]
    },
    world: {
        code: "CREATIVE",
        label: "短剧案例展示",
        project: "Rosa & Tigris",
        title: "谁拥有权力，谁被观看，谁被书写。",
        body: "《Rosa & Tigris》的视觉设计不应只是复古浪漫，而应围绕权力、观看与书写展开。Caroline 作为现代编剧，被迫进入自己写下的性别反转世界，她的视觉成长线从「现代旁观者」转为「古典世界中的改写者」。Arthur 的设计则体现被制度剥夺的男性尊严，与 Caroline 的现代女性意识形成互补与冲突。",
        portal: "穿书通道：现代编剧走进自己写下的世界",
        buildCode: "ROSA & TIGRIS · 世界构建",
        buildTitle: "浪漫、讽刺与轻奇幻张力并存",
        kingdom: "Rosa 王城与 Tigris 旧宅的世界观视觉图",
        places: [
            { name: "Rosa 王城和皇宫", meaning: "宏观制度" },
            { name: "Tigris 旧宅", meaning: "失败历史" },
            { name: "Opera House", meaning: "日常化的权力消费" },
            { name: "穿书通道", meaning: "叙事层面的失控" }
        ],
        buildBody: "角色与场景共同构成一个既浪漫、又讽刺、又具有轻奇幻张力的视觉世界。",
        charactersCode: "CHARACTERS",
        charactersLabel: "人物设定",
        characters: [
            {
                name: "Caroline Green / Caroline Rosa",
                role: "现代编剧灵魂 + 恶名昭著的贵族公主身体",
                paragraphs: [
                    "进入剧本前的 Caroline Green 是现代都市编剧：白衬衫、黑色半裙、随意披散的金棕色头发，妆容干净但略显疲惫，身边常伴随剧本纸页、便签、咖啡杯、笔记本电脑。",
                    "成为 Princess Caroline Rosa 后，她的外形更贵族化。服饰从过度华丽逐渐转向更实用、更有行动感，象征她从逃命者成长为真正能改变世界的人。"
                ],
                image: "Caroline Green 与 Caroline Rosa 人物造型"
            },
            {
                name: "Arthur Tigris",
                role: "战败家族继承人 / 冷峻贵族 / 被命运压抑的男主",
                paragraphs: [
                    "Arthur 是 House Tigris 的唯一继承人，整体造型区别于 Rosa 阵营的明亮权力感。深黑、炭灰、旧金与暗棕构成他的服装体系，皮革、链甲、磨损金属与厚斗篷保留旧荣耀的残影。",
                    "他的视觉关键词是「被剥夺的贵族尊严」。服装不应过度华丽，而应有旧荣耀被磨损的质感，使观众一眼看出他背负 House Tigris 失败后的羞辱与复仇压力。"
                ],
                image: "Arthur Tigris 人物造型"
            }
        ]
    },
    global: {
        code: "GLOBAL",
        label: "海外案例",
        title: "让好故事，走向世界。",
        lead: "不同的世界，同样动人的故事。",
        count: "{count} 部作品 · 全球视野",
        hint: "滚动或拖动旋转，点击查看海报",
        poster: "海报：{title}"
    },
    mcn: {
        code: "MCN",
        label: "品牌 AI 运营",
        title: "品牌 AI MCN，把创作能力变成持续运营服务",
        accounts: [
            "AI 造梦研究所：账号主页与 AI 内容作品",
            "吉食记：账号主页与宠物 IP 内容作品",
            "万万营业中：账号主页与 AI 角色内容作品",
            "AI 原创内容账号：主页与 IP 作品展示"
        ],
        servicesTitle: "服务内容",
        services: [
            ["账号定位", "选题", "生产", "运营", "数据复盘"],
            ["IP 设定", "矩阵账号", "内容栏目", "商业转化"]
        ],
        goalLabel: "合作目标",
        goalBefore: "由单次内容交付，升级为",
        goalHighlight: "可复购、可量化、可持续运营",
        goalAfter: "的内容服务"
    },
    culture: {
        code: "CULTURE",
        label: "公司与团队",
        title: "一支长期协同的创作与技术团队",
        overviewLabel: "制作团队 / 公司概况",
        overviewTitle: "从策划、剧本、制作到分发的全流程执行能力。",
        paragraphs: [
            "广州哇奥文化有限公司是一家专注于短剧内容制作与数字内容运营的文化科技企业，具备从内容策划、剧本开发、拍摄制作到后期包装及多平台分发的全流程执行能力。",
            "公司围绕短剧及数字内容场景，提供稳定的内容生产与运营支持服务，能够根据平台需求快速完成内容开发与交付，并结合数据反馈持续优化内容表现。",
            "团队具备短剧制作与海外内容发行经验，参与项目具备市场验证基础，拥有多平台内容协同与运营能力。未来将持续提升短剧内容工业化生产能力与交付效率，服务平台内容生态建设与内容供给需求。"
        ],
        valuesLabel: "企业文化",
        values: ["本份", "热情", "创造"],
        moments: ["分享 / 背景深研", "项目复盘 / 内部共创", "客户交流 / 签约合影"],
        photo: "{title} · 照片 {index}"
    },
    education: {
        code: "EDUCATION",
        label: "校企共创",
        title: "人才与技术的共建",
        lead: "创始人团队长期与高校保持深度合作，将行业经验与前沿技术带回校园，构建「产、学、研、创」一体化协作生态。",
        schools: ["广东农工商职业技术学院", "广东白云学院国际时尚学院", "广州美术学院视觉艺术设计学院"],
        logo: "{name}校徽",
        benefits: [
            {
                title: "技术反哺教育",
                text: "AI 影视工作坊与实训基地、行业级项目课题植入课程体系、技术沙龙与导师制同步行业动态。"
            },
            {
                title: "人才优先通道",
                text: "在高校中早期识别并招募具有创造潜力的新生力量，建立「在校实训 - 项目参与 - 正式录用」的培养链路。"
            },
            {
                title: "生态共建优势",
                text: "形成敏捷的创作者网络、跨学科创新项目组和持续迭代的行业优质项目库，支撑长期梯队建设。"
            }
        ]
    },
    partners: {
        code: "PARTNERS",
        label: "合作伙伴与平台",
        title: "连接内容生态中的平台、品牌与技术伙伴。",
        names: ["宠胖胖", "贪玩游戏", "方特", "掌阅科技", "爱奇艺", "TikTok", "Stardust TV", "即梦 AI"]
    },
    contact: {
        code: "CONTACT",
        label: "合作洽谈",
        title: "让下一次爆款，从可复制的系统开始。",
        services: ["IP 制作承接", "影视 IP AI 化", "AI 短剧共创", "品牌 AI MCN"],
        company: "广州哇奥文化有限公司",
        personLabel: "联系人",
        person: "张维庆",
        role: "CEO",
        emailLabel: "邮箱",
        copy: "复制",
        copied: "已复制",
        wecomLabel: "企业微信",
        wecomCta: "企业微信咨询",
        wecomHint: "微信扫一扫，直接联系我们",
        wecomQr: "企业微信咨询二维码"
    },
    footer: {
        tagline: "精品内容生态创领者",
        copyright: "© {year} 广州哇奥文化有限公司",
        backToTop: "回到顶部"
    }
};

export default zhHans;
