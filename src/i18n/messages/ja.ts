import type { Messages } from "./types.ts";

const ja: Messages = {
    meta: {
        title: "WAAO（哇奥文化）· AIショートドラマ制作とグローバル配信",
        description:
            "広州哇奥文化有限公司は、上質なコンテンツエコシステムの先導者。AIツールプラットフォーム、上質なショートドラマ制作、グローバル配信を事業の核としています。",
        siteName: "哇奥文化"
    },
    a11y: {
        skip: "本文へスキップ",
        home: "哇奥文化ホーム",
        menu: "メニューを開く",
        closeMenu: "メニューを閉じる",
        close: "閉じる",
        previous: "前へ",
        next: "次へ",
        language: "言語を切り替える",
        playFilm: "ショートフィルム「{title}」を再生",
        viewPoster: "ポスター「{title}」を表示",
        viewPhoto: "写真を表示：{title}"
    },
    cursor: {
        play: "再生",
        view: "表示",
        drag: "ドラッグ"
    },
    nav: {
        works: "作品",
        platform: "プラットフォーム",
        world: "世界観",
        team: "チーム",
        contact: "お問い合わせ"
    },
    hero: {
        name: "哇奥文化",
        kicker: "WAAO CULTURE · AI × FILMMAKING",
        pillars: ["AIツールプラットフォーム", "上質なショートドラマ制作", "グローバル配信"],
        description:
            "確かな映像制作の経験とAIGC技術で、上質なショートドラマ制作、AIツールプラットフォーム、グローバル配信をひとつにつなぎます。",
        scroll: "下へスクロール",
        films: [
            { code: "01 / CHINESE STORIES", title: "中国の物語" },
            { code: "02 / GLOBAL DRAMA", title: "海外ショートドラマ" },
            { code: "03 / FANTASY", title: "ファンタジーの世界" }
        ]
    },
    platform: {
        code: "PLATFORM",
        label: "自社開発のAI動画プラットフォーム",
        title: "成熟した映像の工業化とAIGC技術で、世界のショートドラマ成長市場をつかむ。",
        body: "いま私たちは、AIコンテンツ産業が爆発的に成長する転換点に立っています。哇奥文化は「AIツールプラットフォーム＋上質なショートドラマ制作＋グローバル配信」を事業の核に、成熟した映像の工業化とAIGC技術でコストを抑え、効率を高めています。",
        facts: [
            {
                title: "中央戯劇学院・広州美術学院",
                text: "中核メンバーはこの2校の出身。自社開発のAIプラットフォームを土台に、技術と創造性を融合させています。"
            },
            { title: "初心榜（Chuxin List）年間AIGCリード機関", text: "2025年に選出。" },
            {
                title: "各プラットフォームの急上昇ランキングで首位を獲得",
                text: "作品は国家ラジオ・テレビ総局（NRTA）や中国中央電視台（CCTV）など、公的機関からも評価されています。"
            },
            {
                title: "大手企業のパートナー",
                text: "ByteDance、Tencent、Huaweiなどの大手企業とパートナーシップを結び、グローバルな映像プロジェクトの開発に参画しています。"
            }
        ],
        pillars: ["AIツールプラットフォーム", "上質なショートドラマ制作", "グローバル配信"],
        workflow: [
            "自社開発のAI動画プラットフォーム：絵コンテとキャラクターのワークフロー",
            "自社開発のAI動画プラットフォーム：ノード式の制作フロー"
        ]
    },
    impact: {
        code: "IMPACT",
        label: "ヒット事例",
        title: "ストリーミングの現場で証明されたコンテンツ力",
        lead: "海外ランキングからプラットフォーム上の反応データまで、3つの実績が成長の道筋を示します。",
        cases: [
            {
                label: "公開後の再生回数",
                value: "1.1",
                unit: "億",
                note: "AI実写風ドラマの海外ランキングで第1位",
                stats: [],
                images: ["海外ショートドラマのランキング画面", "再生データ管理画面の一覧"]
            },
            {
                label: "プラットフォーム累計再生回数",
                value: "3.6",
                unit: "億",
                note: "",
                stats: [
                    { label: "いいね", value: "426万" },
                    { label: "コメント", value: "16.6万" },
                    { label: "保存", value: "50.6万" },
                    { label: "シェア", value: "247.8万" }
                ],
                images: ["ヒット事例02：ショート動画の反応画面"]
            },
            {
                label: "全ネットワーク累計再生回数",
                value: "1.2",
                unit: "億",
                note: "",
                stats: [
                    { label: "いいね", value: "200万" },
                    { label: "コメント", value: "8万" },
                    { label: "保存", value: "12万" },
                    { label: "シェア", value: "15万" }
                ],
                images: ["ヒット事例03：ショート動画の反応画面"]
            }
        ]
    },
    journey: {
        code: "JOURNEY",
        label: "事業の歩み",
        title: "チームの立ち上げから、コンテンツ・チャネル・事業化の三段階の検証へ",
        steps: [
            {
                code: "PRODUCTION",
                title: "AI動画コンテンツ制作",
                text: "企画から仕上げまで担える、成熟した制作チーム",
                images: ["哇奥文化のオフィスとコンテンツ制作チーム", "哇奥文化のオフィス入口"]
            },
            {
                code: "VALIDATION",
                title: "コンテンツの検証",
                text: "IPアカウントを短期間で立ち上げ",
                images: ["ペットIPのショート動画作品と反応データ"]
            },
            {
                code: "DISTRIBUTION",
                title: "チャネルの拡大",
                text: "NetShort、TikTok、Dreamwave、Tencent WeTV、Fantawild、iReader Technologyなどと提携",
                images: ["Stardust ショートドラマ配信プラットフォームの紹介"]
            },
            {
                code: "GROWTH",
                title: "事業化の拡大",
                text: "IPの長期運営",
                images: ["継続運営している複数のIPアカウントとプラットフォームデータ"]
            }
        ]
    },
    world: {
        code: "CREATIVE",
        label: "ショートドラマ事例",
        project: "Rosa & Tigris",
        title: "誰が権力を握り、誰が見られ、誰が書くのか。",
        body: "『Rosa & Tigris』のビジュアルデザインは、単なるレトロなロマンスにとどまらず、権力、まなざし、そして書くという行為を軸に展開します。現代の脚本家Carolineは、自分が書いた性別逆転の世界に入り込むことになり、その視覚的な成長は「現代の傍観者」から「古典世界の書き換え者」へと移り変わります。Arthurのデザインは、制度によって奪われた男性の尊厳を体現し、Carolineの現代的な女性意識と補い合い、ときにぶつかり合います。",
        portal: "本の扉：現代の脚本家が、自ら書いた世界へ足を踏み入れる",
        buildCode: "ROSA & TIGRIS · 世界観の構築",
        buildTitle: "ロマンス、風刺、軽やかなファンタジーの緊張感が同居する世界",
        kingdom: "Rosa王都とTigris旧邸の世界観ビジュアル",
        places: [
            { name: "Rosa王都と王宮", meaning: "マクロな制度" },
            { name: "Tigris旧邸", meaning: "敗北の歴史" },
            { name: "Opera House", meaning: "日常化した権力の消費" },
            { name: "本の扉", meaning: "物語レベルでの制御不能" }
        ],
        buildBody:
            "キャラクターと舞台が合わさり、ロマンチックで、風刺が効いていて、軽やかなファンタジーの緊張感をそなえたビジュアル世界を築いています。",
        charactersCode: "CHARACTERS",
        charactersLabel: "キャラクター設定",
        characters: [
            {
                name: "Caroline Green / Caroline Rosa",
                role: "現代の脚本家の魂と、悪名高い貴族の王女の身体",
                paragraphs: [
                    "脚本の世界に入る前のCaroline Greenは、現代の都会に暮らす脚本家です。白いシャツに黒のスカート、無造作に下ろしたブロンドがかった茶髪、清潔感のある化粧にどこか疲れをにじませ、脚本の紙束や付箋、コーヒーカップ、ノートPCがいつもそばにあります。",
                    "Princess Caroline Rosaになってからは、装いがいっそう貴族的になります。衣装は過度な華やかさから次第に実用的で動きやすいものへと変わり、逃げ惑う存在から、世界を変えられる存在へと成長していく姿を象徴します。"
                ],
                image: "Caroline GreenとCaroline Rosaのキャラクタービジュアル"
            },
            {
                name: "Arthur Tigris",
                role: "敗れた名門の後継者／冷徹な貴族／運命に抑えつけられた主人公",
                paragraphs: [
                    "ArthurはHouse Tigrisの唯一の後継者です。全体の装いは、Rosa陣営の明るく華やかな権力の印象とは一線を画します。漆黒、チャコールグレー、古びた金、焦げ茶で衣装を構成し、革、鎖帷子、摩耗した金属、厚手のマントが往年の栄光の名残をとどめています。",
                    "ビジュアルのキーワードは「奪われた貴族の尊厳」。衣装は華美に走らず、古い栄光がすり減った質感を持たせることで、House Tigris敗北後に背負う屈辱と復讐への重圧が、ひと目で観客に伝わるようにします。"
                ],
                image: "Arthur Tigrisのキャラクタービジュアル"
            }
        ]
    },
    global: {
        code: "GLOBAL",
        label: "海外事例",
        title: "よい物語を、世界へ。",
        lead: "異なる世界でも、心を動かす物語は同じ。",
        count: "{count}作品 · グローバルな視野",
        hint: "スクロールまたはドラッグで回転、クリックでポスターを表示",
        poster: "ポスター：{title}"
    },
    mcn: {
        code: "MCN",
        label: "ブランドAI運用",
        title: "ブランドAI MCN：制作力を、継続的な運用サービスへ",
        accounts: [
            "AI造夢研究所：アカウントのトップページとAIコンテンツ作品",
            "吉食記：アカウントのトップページとペットIPコンテンツ作品",
            "万万営業中：アカウントのトップページとAIキャラクターのコンテンツ作品",
            "AIオリジナルコンテンツのアカウント：トップページとIP作品の紹介"
        ],
        servicesTitle: "サービス内容",
        services: [
            ["アカウント設計", "テーマ選定", "制作", "運用", "データ振り返り"],
            ["IP設定", "マトリクス運用", "コンテンツ企画", "収益化"]
        ],
        goalLabel: "目指す姿",
        goalBefore: "単発のコンテンツ納品から、",
        goalHighlight: "リピートでき、数値で測れ、継続して運用できる",
        goalAfter: "コンテンツサービスへ"
    },
    culture: {
        code: "CULTURE",
        label: "会社とチーム",
        title: "長く協働してきた、制作と技術のチーム",
        overviewLabel: "制作チーム／会社概要",
        overviewTitle: "企画、脚本、制作から配信まで、一気通貫で実行する力。",
        paragraphs: [
            "広州哇奥文化有限公司は、ショートドラマの制作とデジタルコンテンツの運用に特化したカルチャーテック企業です。コンテンツ企画、脚本開発、撮影・制作から、ポストプロダクション、複数プラットフォームへの配信まで、一貫して実行する力を備えています。",
            "ショートドラマとデジタルコンテンツの領域で、安定したコンテンツ制作と運用支援を提供しています。プラットフォームのニーズに応じてコンテンツの開発と納品を素早く進め、データのフィードバックをもとにコンテンツの成果を継続的に高めています。",
            "チームにはショートドラマ制作と海外向けコンテンツ配信の経験があり、手がけたプロジェクトは市場での検証実績を持ち、複数プラットフォームにまたがるコンテンツ連携と運用の力も備えています。今後もショートドラマの工業化された制作力と納品効率を高め続け、プラットフォームのコンテンツエコシステムづくりとコンテンツ供給のニーズに応えていきます。"
        ],
        valuesLabel: "企業文化",
        values: ["実直", "情熱", "創造"],
        moments: ["シェア／背景リサーチ", "プロジェクト振り返り／社内共創", "お客様との交流／契約記念撮影"],
        photo: "{title} · 写真 {index}"
    },
    education: {
        code: "EDUCATION",
        label: "産学共創",
        title: "人材と技術をともに育てる",
        lead: "創業者チームは長年にわたり大学と深く連携し、業界の経験と最先端の技術をキャンパスへ還元しながら、「産・学・研・創」が一体となった協働エコシステムを築いています。",
        schools: ["広東農工商職業技術学院", "広東白雲学院 国際ファッション学院", "広州美術学院 視覚芸術デザイン学院"],
        logo: "{name}の校章",
        benefits: [
            {
                title: "技術を教育へ還元",
                text: "AI映像ワークショップと実習拠点、業界水準のプロジェクト課題をカリキュラムに組み込み、技術サロンとメンター制度で業界の最新動向を共有します。"
            },
            {
                title: "人材の優先ルート",
                text: "創造力のある新しい人材を大学の段階で早期に見いだして採用し、「在学中の実習、プロジェクト参加、正式採用」という育成の流れをつくります。"
            },
            {
                title: "エコシステムを共に築く強み",
                text: "機動力のあるクリエイターネットワーク、分野を横断するイノベーションチーム、更新され続ける業界の優良プロジェクトライブラリが、長期的な人材層づくりを支えます。"
            }
        ]
    },
    partners: {
        code: "PARTNERS",
        label: "パートナーとプラットフォーム",
        title: "コンテンツエコシステムを担うプラットフォーム、ブランド、技術パートナーとつながる。",
        names: [
            "寵胖胖（Chongpangpang）",
            "貪玩ゲーム（Tanwan Games）",
            "Fantawild",
            "掌閲科技（iReader Technology）",
            "iQIYI",
            "TikTok",
            "Stardust TV",
            "Jimeng AI（Dreamina）"
        ]
    },
    contact: {
        code: "CONTACT",
        label: "お問い合わせ",
        title: "次のヒットを、再現できる仕組みから。",
        services: ["IP制作の受託", "映像IPのAI化", "AIショートドラマ共創", "ブランドAI MCN"],
        company: "広州哇奥文化有限公司",
        personLabel: "担当者",
        person: "張維慶（Zhang Weiqing）",
        role: "CEO",
        emailLabel: "メール",
        copy: "コピー",
        copied: "コピーしました",
        wecomLabel: "WeCom（企業微信）",
        wecomCta: "WeComで相談する",
        wecomHint: "WeChatでスキャンして、直接ご連絡ください",
        wecomQr: "WeCom相談用QRコード"
    },
    footer: {
        tagline: "上質なコンテンツエコシステムの先導者",
        copyright: "© {year} 広州哇奥文化有限公司",
        backToTop: "ページの先頭へ"
    }
};

export default ja;
