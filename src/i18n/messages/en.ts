import type { Messages } from "./types.ts";

const en: Messages = {
    meta: {
        title: "WAAO · AI Short Drama Studio & Global Distribution",
        description:
            "Guangzhou Waao Culture Co., Ltd. is a pioneer of premium content ecosystems, built on an AI tools platform, premium short drama production and global distribution.",
        siteName: "WAAO"
    },
    a11y: {
        skip: "Skip to content",
        home: "WAAO home",
        menu: "Open menu",
        closeMenu: "Close menu",
        close: "Close",
        previous: "Previous",
        next: "Next",
        language: "Change language",
        playFilm: "Play the short film “{title}”",
        viewPoster: "View the poster for “{title}”",
        viewPhoto: "View photo: {title}"
    },
    cursor: {
        play: "Play",
        view: "View",
        drag: "Drag"
    },
    nav: {
        works: "Works",
        platform: "Platform",
        world: "World",
        team: "Team",
        contact: "Contact"
    },
    hero: {
        name: "WAAO",
        kicker: "WAAO CULTURE · AI × FILMMAKING",
        pillars: ["AI tools platform", "Premium short drama production", "Global distribution"],
        description:
            "Proven film and TV experience meets AIGC technology, connecting premium short drama production, an AI tools platform and global distribution.",
        scroll: "Scroll down",
        films: [
            { code: "01 / CHINESE STORIES", title: "Chinese stories" },
            { code: "02 / GLOBAL DRAMA", title: "Overseas short dramas" },
            { code: "03 / FANTASY", title: "Fantasy worlds" }
        ]
    },
    platform: {
        code: "PLATFORM",
        label: "In-house AI video platform",
        title: "Industrialized filmmaking meets AIGC to capture the global micro-drama growth market.",
        body: "We stand at the tipping point of the AI content boom. WAAO is built on an AI tools platform, premium short drama production and global distribution, using mature industrialized film production and AIGC technology to cut costs and raise efficiency.",
        facts: [
            {
                title: "The Central Academy of Drama · Guangzhou Academy of Fine Arts",
                text: "Our core members come from these two institutions, and our in-house AI platform brings technology and creativity together."
            },
            { title: "Chuxin List — AIGC Leading Institution of the Year", text: "Awarded in 2025." },
            {
                title: "Topping trending lists across major platforms",
                text: "Our works have been recognized by the National Radio and Television Administration (NRTA), CCTV and other official bodies."
            },
            {
                title: "Partner to leading companies",
                text: "A partner of ByteDance, Tencent, Huawei and other industry leaders, taking part in global film and TV projects."
            }
        ],
        pillars: ["AI tools platform", "Premium short drama production", "Global distribution"],
        workflow: [
            "In-house AI video platform: storyboard and character workflow",
            "In-house AI video platform: node-based production pipeline"
        ]
    },
    impact: {
        code: "IMPACT",
        label: "Hit cases",
        title: "Content proven at streaming scale",
        lead: "From overseas charts to platform engagement data, three sets of results show the path of growth.",
        cases: [
            {
                label: "Views since launch",
                value: "110",
                unit: "M",
                note: "No. 1 on the overseas chart for AI live-action dramas",
                stats: [],
                images: ["Overseas short drama chart interface", "Views dashboard list"]
            },
            {
                label: "Total platform views",
                value: "360",
                unit: "M",
                note: "",
                stats: [
                    { label: "Likes", value: "4.26M" },
                    { label: "Comments", value: "166K" },
                    { label: "Saves", value: "506K" },
                    { label: "Shares", value: "2.48M" }
                ],
                images: ["Hit case 02: short video engagement interface"]
            },
            {
                label: "Total views across the web",
                value: "120",
                unit: "M",
                note: "",
                stats: [
                    { label: "Likes", value: "2M" },
                    { label: "Comments", value: "80K" },
                    { label: "Saves", value: "120K" },
                    { label: "Shares", value: "150K" }
                ],
                images: ["Hit case 03: short video engagement interface"]
            }
        ]
    },
    journey: {
        code: "JOURNEY",
        label: "Business path",
        title: "From a founding team to proof in content, channels and commercialization",
        steps: [
            {
                code: "PRODUCTION",
                title: "AI video production",
                text: "A mature, full-pipeline creative team",
                images: ["The WAAO office and content production team", "The WAAO office entrance"]
            },
            {
                code: "VALIDATION",
                title: "Content validation",
                text: "Rapid launch of IP accounts",
                images: ["Pet IP short videos and engagement data"]
            },
            {
                code: "DISTRIBUTION",
                title: "Channel expansion",
                text: "Partnerships with NetShort, TikTok, Dreamwave, Tencent WeTV, Fantawild, iReader Technology and more",
                images: ["Stardust short drama distribution platform showcase"]
            },
            {
                code: "GROWTH",
                title: "Commercial expansion",
                text: "Long-cycle IP operation",
                images: ["Multiple actively run IP accounts and platform data"]
            }
        ]
    },
    world: {
        code: "CREATIVE",
        label: "Short drama showcase",
        project: "Rosa & Tigris",
        title: "Who holds power, who is watched, who gets to write.",
        body: "The visual design of “Rosa & Tigris” should be more than retro romance. It is built around power, being watched and the act of writing. Caroline, a modern screenwriter, is forced into the gender-reversed world she herself wrote, and her visual arc moves from “modern bystander” to “rewriter within a classical world.” Arthur's design reflects male dignity stripped away by the system, complementing and clashing with Caroline's modern female consciousness.",
        portal: "The book portal: a modern screenwriter steps into the world she wrote",
        buildCode: "ROSA & TIGRIS · WORLD BUILDING",
        buildTitle: "Romance, satire and light-fantasy tension in one world",
        kingdom: "Concept art of the Rosa royal city and the old Tigris estate",
        places: [
            { name: "Rosa royal city and palace", meaning: "Institutions at scale" },
            { name: "Old Tigris estate", meaning: "A history of failure" },
            { name: "Opera House", meaning: "Power consumed as everyday routine" },
            { name: "The book portal", meaning: "The narrative slipping out of control" }
        ],
        buildBody:
            "Characters and settings together form a visual world that is at once romantic, satirical and charged with light-fantasy tension.",
        charactersCode: "CHARACTERS",
        charactersLabel: "Character design",
        characters: [
            {
                name: "Caroline Green / Caroline Rosa",
                role: "A modern screenwriter's soul in the body of a notorious noble princess",
                paragraphs: [
                    "Before entering the script, Caroline Green is a modern urban screenwriter: white shirt, black midi skirt, golden-brown hair worn loose, clean makeup with a hint of fatigue, and always surrounded by script pages, sticky notes, coffee cups and a laptop.",
                    "As Princess Caroline Rosa, her look becomes more aristocratic. Her costumes shift from excessive opulence toward something more practical and ready for action, symbolizing her growth from a fugitive into someone who can truly change the world."
                ],
                image: "Character looks of Caroline Green and Caroline Rosa"
            },
            {
                name: "Arthur Tigris",
                role: "Heir of a defeated house / stern nobleman / a male lead weighed down by fate",
                paragraphs: [
                    "Arthur is the sole heir of House Tigris, and his overall look stands apart from the bright, authoritative feel of the Rosa camp. Deep black, charcoal gray, old gold and dark brown make up his wardrobe, while leather, chain mail, worn metal and heavy cloaks keep a trace of former glory.",
                    "His visual keyword is “stripped noble dignity.” The costume should not be overly ornate. It should carry the texture of worn-down glory, so that the audience sees at a glance the shame and the pressure for revenge he carries after the fall of House Tigris."
                ],
                image: "Character look of Arthur Tigris"
            }
        ]
    },
    global: {
        code: "GLOBAL",
        label: "Overseas cases",
        title: "Taking great stories to the world.",
        lead: "Different worlds, equally moving stories.",
        count: "{count} titles · A global view",
        hint: "Scroll or drag to rotate, click to view the poster",
        poster: "Poster: {title}"
    },
    mcn: {
        code: "MCN",
        label: "Brand AI operations",
        title: "Brand AI MCN: turning creative capability into ongoing operations",
        accounts: [
            "AI Dream Lab: account homepage and AI content",
            "Jishiji: account homepage and pet IP content",
            "Wanwan Now Open: account homepage and AI character content",
            "AI original content account: homepage and IP showcase"
        ],
        servicesTitle: "Services",
        services: [
            ["Account positioning", "Topic planning", "Production", "Operations", "Data review"],
            ["IP development", "Account matrix", "Content series", "Monetization"]
        ],
        goalLabel: "Partnership goal",
        goalBefore: "Upgrading one-off content delivery into a content service that is ",
        goalHighlight: "repeatable, measurable and sustainable",
        goalAfter: " to operate"
    },
    culture: {
        code: "CULTURE",
        label: "Company and team",
        title: "A creative and technical team built to work together for the long haul",
        overviewLabel: "Production team / company overview",
        overviewTitle: "End-to-end execution, from planning and scripts to production and distribution.",
        paragraphs: [
            "Guangzhou Waao Culture Co., Ltd. is a cultural technology company focused on short drama production and digital content operations, with end-to-end capability across content planning, script development, filming, post-production packaging and multi-platform distribution.",
            "Built around short drama and digital content scenarios, the company provides stable content production and operations support. It can quickly develop and deliver content to platform requirements, and keeps improving content performance based on data feedback.",
            "The team has experience in short drama production and overseas distribution, its projects have a track record of market validation, and it is equipped for multi-platform content collaboration and operations. Going forward, we will keep strengthening industrialized short drama production and delivery efficiency, serving the content ecosystems and content supply needs of our platforms."
        ],
        valuesLabel: "Our culture",
        values: ["Grounded", "Passionate", "Creative"],
        moments: [
            "Sharing / background research",
            "Project retrospectives / internal co-creation",
            "Client exchanges / signing photos"
        ],
        photo: "{title} · Photo {index}"
    },
    education: {
        code: "EDUCATION",
        label: "School–industry co-creation",
        title: "Building talent and technology together",
        lead: "Our founding team has long worked closely with universities, bringing industry experience and cutting-edge technology back to campus to build an integrated ecosystem of industry, education, research and innovation.",
        schools: [
            "Guangdong AIB Polytechnic",
            "School of International Fashion, Guangdong Baiyun University",
            "School of Visual Arts Design, Guangzhou Academy of Fine Arts"
        ],
        logo: "{name} emblem",
        benefits: [
            {
                title: "Technology giving back to education",
                text: "AI filmmaking workshops and training bases, industry-grade project topics built into the curriculum, and tech salons and mentorship that keep students current with the industry."
            },
            {
                title: "A priority talent pipeline",
                text: "We identify and recruit promising new talent early on campus, building a development path from in-school training to project participation to full-time hire."
            },
            {
                title: "The advantage of a shared ecosystem",
                text: "An agile creator network, cross-disciplinary innovation teams and an ever-growing library of quality industry projects underpin long-term talent development."
            }
        ]
    },
    partners: {
        code: "PARTNERS",
        label: "Partners and platforms",
        title: "Connecting the platforms, brands and technology partners of the content ecosystem.",
        names: [
            "Chongpangpang",
            "Tanwan Games",
            "Fantawild",
            "iReader Technology",
            "iQIYI",
            "TikTok",
            "Stardust TV",
            "Jimeng AI (Dreamina)"
        ]
    },
    contact: {
        code: "CONTACT",
        label: "Partner with us",
        title: "Let the next hit start with a repeatable system.",
        services: ["IP production", "AI adaptation of film and TV IP", "AI short drama co-creation", "Brand AI MCN"],
        company: "Guangzhou Waao Culture Co., Ltd.",
        personLabel: "Contact",
        person: "Zhang Weiqing",
        role: "CEO",
        emailLabel: "Email",
        copy: "Copy",
        copied: "Copied",
        wecomLabel: "WeCom",
        wecomCta: "Chat on WeCom",
        wecomHint: "Scan with WeChat to reach us directly",
        wecomQr: "WeCom consultation QR code"
    },
    footer: {
        tagline: "Pioneer of premium content ecosystems",
        copyright: "© {year} Guangzhou Waao Culture Co., Ltd.",
        backToTop: "Back to top"
    }
};

export default en;
