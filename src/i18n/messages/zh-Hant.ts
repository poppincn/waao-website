import type { Messages } from "./types.ts";

const zhHant: Messages = {
    meta: {
        title: "哇奥文化 WAAO · AI 短劇創作與全球化發行",
        description: "广州哇奥文化有限公司，精品內容生態領航者，以 AI 工具平台、精品短劇創作與全球化發行為核心。",
        siteName: "哇奥文化"
    },
    a11y: {
        skip: "跳到主要內容",
        home: "哇奥文化首頁",
        menu: "開啟選單",
        closeMenu: "關閉選單",
        close: "關閉",
        previous: "上一張",
        next: "下一張",
        language: "切換語言",
        playFilm: "播放短片《{title}》",
        viewPoster: "檢視海報《{title}》",
        viewPhoto: "檢視照片：{title}"
    },
    cursor: {
        play: "播放",
        view: "檢視",
        drag: "拖曳"
    },
    nav: {
        works: "作品",
        platform: "平台",
        world: "世界觀",
        team: "團隊",
        contact: "合作洽談"
    },
    hero: {
        name: "哇奥文化",
        kicker: "WAAO CULTURE · AI × FILMMAKING",
        pillars: ["AI 工具平台", "精品短劇創作", "全球化發行"],
        description: "以成熟的影視經驗與 AIGC 技術，串連精品短劇創作、AI 工具平台與全球化發行。",
        scroll: "向下捲動",
        films: [
            { code: "01 / CHINESE STORIES", title: "中式故事" },
            { code: "02 / GLOBAL DRAMA", title: "海外短劇" },
            { code: "03 / FANTASY", title: "奇幻世界" }
        ]
    },
    platform: {
        code: "PLATFORM",
        label: "自創 AI 影片平台",
        title: "以成熟的影視工業化與 AIGC 技術，搶占全球微短劇增量市場。",
        body: "此刻，我們正站在 AI 內容產業爆發的奇點上。哇奥文化以「AI 工具平台 + 精品短劇創作 + 全球化發行」為核心，結合成熟的影視工業化與 AIGC 技術，降低成本、提升效率。",
        facts: [
            {
                title: "中央戲劇學院 · 廣州美術學院",
                text: "核心成員來自這兩所院校，依託自建 AI 平台，讓技術與創意融合。"
            },
            { title: "初心榜年度 AIGC 引領機構", text: "2025 年獲評。" },
            { title: "登上各大平台熱搜榜首", text: "作品獲國家廣播電視總局、央視等官方肯定。" },
            { title: "頭部企業合作夥伴", text: "與字節跳動、騰訊、華為等頭部企業合作，參與全球影視專案開發。" }
        ],
        pillars: ["AI 工具平台", "精品短劇創作", "全球化發行"],
        workflow: ["自創 AI 影片平台：分鏡與角色工作流程", "自創 AI 影片平台：節點式製作流程"]
    },
    impact: {
        code: "IMPACT",
        label: "爆款案例",
        title: "在串流中印證的內容實力",
        lead: "從海外榜單到平台互動資料，三組成績呈現成長軌跡。",
        cases: [
            {
                label: "上線播放量",
                value: "1.1",
                unit: "億",
                note: "AI 仿真人劇海外排行榜 Top 1",
                stats: [],
                images: ["海外短劇榜單介面", "播放資料後台清單"]
            },
            {
                label: "平台累計播放",
                value: "3.6",
                unit: "億",
                note: "",
                stats: [
                    { label: "按讚", value: "426 萬" },
                    { label: "留言", value: "16.6 萬" },
                    { label: "收藏", value: "50.6 萬" },
                    { label: "轉發", value: "247.8 萬" }
                ],
                images: ["爆款案例 02 短影片互動介面"]
            },
            {
                label: "全網播放量",
                value: "1.2",
                unit: "億",
                note: "",
                stats: [
                    { label: "按讚", value: "200 萬" },
                    { label: "留言", value: "8 萬" },
                    { label: "收藏", value: "12 萬" },
                    { label: "轉發", value: "15 萬" }
                ],
                images: ["爆款案例 03 短影片互動介面"]
            }
        ]
    },
    journey: {
        code: "JOURNEY",
        label: "業務路徑",
        title: "從團隊起步，通過內容、通路與商業化三重驗證",
        steps: [
            {
                code: "PRODUCTION",
                title: "AI 影片內容製作",
                text: "成熟的全流程創作團隊",
                images: ["哇奥文化辦公室與內容製作團隊", "哇奥文化辦公室入口"]
            },
            {
                code: "VALIDATION",
                title: "內容驗證",
                text: "IP 帳號快速啟動",
                images: ["寵物 IP 短影片作品及互動資料"]
            },
            {
                code: "DISTRIBUTION",
                title: "通路拓展",
                text: "與 NetShort、TikTok、Dreamwave、騰訊 WeTV、華強方特、掌閱科技等建立合作",
                images: ["Stardust 短劇發行平台展示"]
            },
            {
                code: "GROWTH",
                title: "商業化擴展",
                text: "IP 長週期經營",
                images: ["多個持續經營的 IP 帳號及平台資料"]
            }
        ]
    },
    world: {
        code: "CREATIVE",
        label: "短劇案例展示",
        project: "Rosa & Tigris",
        title: "誰握有權力，誰被注視，誰在書寫。",
        body: "《Rosa & Tigris》的視覺設計不該只是復古浪漫，而應圍繞權力、注視與書寫展開。Caroline 身為現代編劇，被迫走進自己筆下性別反轉的世界，她的視覺成長線，從「現代旁觀者」轉為「古典世界中的改寫者」。Arthur 的設計則體現被制度剝奪的男性尊嚴，與 Caroline 的現代女性意識形成互補與衝突。",
        portal: "穿書通道：現代編劇走進自己寫下的世界",
        buildCode: "ROSA & TIGRIS · 世界建構",
        buildTitle: "浪漫、諷刺與輕奇幻張力並存",
        kingdom: "Rosa 王城與 Tigris 舊宅的世界觀視覺圖",
        places: [
            { name: "Rosa 王城和皇宮", meaning: "宏觀制度" },
            { name: "Tigris 舊宅", meaning: "失敗的歷史" },
            { name: "Opera House", meaning: "日常化的權力消費" },
            { name: "穿書通道", meaning: "敘事層面的失控" }
        ],
        buildBody: "角色與場景共同構成一個既浪漫、又諷刺、又帶有輕奇幻張力的視覺世界。",
        charactersCode: "CHARACTERS",
        charactersLabel: "人物設定",
        characters: [
            {
                name: "Caroline Green / Caroline Rosa",
                role: "現代編劇的靈魂 + 惡名昭彰的貴族公主之身",
                paragraphs: [
                    "進入劇本前的 Caroline Green 是現代都會編劇：白襯衫、黑色半身裙、隨意披散的金棕色頭髮，妝容乾淨卻略顯疲憊，身邊總少不了劇本紙頁、便利貼、咖啡杯與筆記型電腦。",
                    "成為 Princess Caroline Rosa 後，她的外形更顯貴族氣息。服飾從過度華麗逐漸轉向更實用、更具行動感，象徵她從逃命者成長為真正能改變世界的人。"
                ],
                image: "Caroline Green 與 Caroline Rosa 人物造型"
            },
            {
                name: "Arthur Tigris",
                role: "戰敗家族繼承人 / 冷峻貴族 / 被命運壓抑的男主角",
                paragraphs: [
                    "Arthur 是 House Tigris 唯一的繼承人，整體造型有別於 Rosa 陣營明亮的權力感。深黑、炭灰、舊金與暗棕構成他的服裝體系，皮革、鎖子甲、磨損的金屬與厚重斗篷，保留著昔日榮耀的殘影。",
                    "他的視覺關鍵詞是「被剝奪的貴族尊嚴」。服裝不該過度華麗，而應帶有舊榮耀被磨損的質感，讓觀眾一眼看出他在 House Tigris 失敗後所背負的屈辱與復仇壓力。"
                ],
                image: "Arthur Tigris 人物造型"
            }
        ]
    },
    global: {
        code: "GLOBAL",
        label: "海外案例",
        title: "讓好故事，走向世界。",
        lead: "不同的世界，同樣動人的故事。",
        count: "{count} 部作品 · 全球視野",
        hint: "捲動或拖曳旋轉，點擊檢視海報",
        poster: "海報：{title}"
    },
    mcn: {
        code: "MCN",
        label: "品牌 AI 經營",
        title: "品牌 AI MCN，把創作能力變成持續經營的服務",
        accounts: [
            "AI 造夢研究所：帳號首頁與 AI 內容作品",
            "吉食記：帳號首頁與寵物 IP 內容作品",
            "萬萬營業中：帳號首頁與 AI 角色內容作品",
            "AI 原創內容帳號：首頁與 IP 作品展示"
        ],
        servicesTitle: "服務內容",
        services: [
            ["帳號定位", "選題", "製作", "經營", "資料複盤"],
            ["IP 設定", "矩陣帳號", "內容專欄", "商業轉化"]
        ],
        goalLabel: "合作目標",
        goalBefore: "從單次內容交付，升級為",
        goalHighlight: "可回購、可量化、可持續經營",
        goalAfter: "的內容服務"
    },
    culture: {
        code: "CULTURE",
        label: "公司與團隊",
        title: "一支長期協作的創作與技術團隊",
        overviewLabel: "製作團隊 / 公司概況",
        overviewTitle: "從企劃、劇本、製作到發行的全流程執行能力。",
        paragraphs: [
            "广州哇奥文化有限公司是一家專注於短劇內容製作與數位內容經營的文化科技企業，具備從內容企劃、劇本開發、拍攝製作到後期包裝及多平台發行的全流程執行能力。",
            "公司圍繞短劇及數位內容場景，提供穩定的內容生產與經營支援服務，能依平台需求快速完成內容開發與交付，並結合資料回饋持續優化內容表現。",
            "團隊具備短劇製作與海外內容發行經驗，參與的專案均有市場驗證基礎，並擁有多平台內容協作與經營能力。未來將持續提升短劇內容的工業化生產能力與交付效率，服務平台內容生態建設與內容供給需求。"
        ],
        valuesLabel: "企業文化",
        values: ["本分", "熱情", "創造"],
        moments: ["分享 / 背景深研", "專案復盤 / 內部共創", "客戶交流 / 簽約合影"],
        photo: "{title} · 照片 {index}"
    },
    education: {
        code: "EDUCATION",
        label: "校企共創",
        title: "人才與技術的共建",
        lead: "創辦人團隊長期與高校保持深度合作，將業界經驗與前沿技術帶回校園，打造「產、學、研、創」一體化的協作生態。",
        schools: ["廣東農工商職業技術學院", "廣東白雲學院國際時尚學院", "廣州美術學院視覺藝術設計學院"],
        logo: "{name}校徽",
        benefits: [
            {
                title: "技術反哺教育",
                text: "AI 影視工作坊與實訓基地、業界級專案課題融入課程體系、技術沙龍與導師制同步產業動態。"
            },
            {
                title: "人才優先管道",
                text: "在高校中及早發掘並延攬具創作潛力的新生力量，建立「在校實訓 - 專案參與 - 正式錄用」的培養鏈路。"
            },
            {
                title: "生態共建優勢",
                text: "形成靈活的創作者網路、跨學科創新專案組與持續迭代的業界優質專案庫，支撐長期梯隊建設。"
            }
        ]
    },
    partners: {
        code: "PARTNERS",
        label: "合作夥伴與平台",
        title: "串連內容生態中的平台、品牌與技術夥伴。",
        names: ["寵胖胖", "貪玩遊戲", "方特", "掌閱科技", "愛奇藝", "TikTok", "Stardust TV", "即夢 AI"]
    },
    contact: {
        code: "CONTACT",
        label: "合作洽談",
        title: "讓下一個爆款，從可複製的系統開始。",
        services: ["IP 製作承接", "影視 IP AI 化", "AI 短劇共創", "品牌 AI MCN"],
        company: "广州哇奥文化有限公司",
        personLabel: "聯絡人",
        person: "张维庆",
        role: "CEO",
        emailLabel: "電子郵件",
        copy: "複製",
        copied: "已複製",
        wecomLabel: "企業微信",
        wecomCta: "企業微信諮詢",
        wecomHint: "用微信掃一掃，直接聯絡我們",
        wecomQr: "企業微信諮詢 QR Code"
    },
    footer: {
        tagline: "精品內容生態領航者",
        copyright: "© {year} 广州哇奥文化有限公司",
        backToTop: "回到頂端"
    }
};

export default zhHant;
