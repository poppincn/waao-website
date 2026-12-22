import {
    image,
    images,
    lines,
    list,
    number,
    pairs,
    string,
    text,
    url,
    video,
    type Data,
    type Shape
} from "./fields.ts";

// 每个区块开头那行小字「01 PLATFORM / Waao Studio」和大标题；编号按区块在页面里的顺序自动算
const heading = {
    code: string("英文代号"),
    label: string("栏目名"),
    title: text("标题")
};

interface BlockType<S extends Shape> {
    label: string;
    description: string;
    // 占几个编号：首屏不编号，校企共创里还带着「合作伙伴」一栏
    numbers: number;
    shape: S;
}

const block = <S extends Shape>(definition: BlockType<S>) => definition;

// 首页的十种区块。字段有增减时把 version 加一，后台会为旧内容保留旧版表单
export const version = 1;

export const blocks = {
    hero: block({
        label: "首屏短片",
        description: "打开网站看到的第一屏：字标、三项业务和三部短片",
        numbers: 0,
        shape: {
            kicker: string("字标上方的小字"),
            pillars: lines("三项业务"),
            description: text("简介"),
            films: list(
                "短片",
                {
                    code: string("编号与英文名"),
                    title: string("片名"),
                    loop: video("循环片段（无声 MP4）"),
                    loopPoster: image("循环片段的封面"),
                    video: video("完整短片（MP4）"),
                    poster: image("完整短片的封面")
                },
                { min: 3, max: 3 }
            )
        }
    }),
    platform: block({
        label: "平台介绍",
        description: "公司定位、四条实力说明、三项业务和两张平台截图",
        numbers: 1,
        shape: {
            ...heading,
            body: text("正文"),
            facts: list("实力说明", { title: string("标题"), text: text("说明") }),
            pillars: lines("三项业务，第一项链接到 Waao Studio"),
            screens: list("平台截图", { image: image("截图"), caption: string("图注") }, { max: 2 })
        }
    }),
    impact: block({
        label: "爆款案例",
        description: "作品数据与作品页截图，可以放多组",
        numbers: 1,
        shape: {
            ...heading,
            lead: text("导语"),
            cases: list("案例", {
                label: string("数据名称，如「收藏」"),
                prefix: string("数字前的字，可留空"),
                value: string("数字"),
                unit: string("单位"),
                note: string("补充说明，可留空"),
                stats: pairs("其他数据"),
                pictures: images("截图", 4)
            })
        }
    }),
    journey: block({
        label: "业务路径",
        description: "横向滚动的几个阶段，每个阶段一到两张图",
        numbers: 1,
        shape: {
            ...heading,
            steps: list("阶段", {
                code: string("英文代号"),
                title: string("标题"),
                text: text("说明"),
                pictures: images("图片", 2)
            })
        }
    }),
    world: block({
        label: "作品世界观",
        description: "一部作品的世界观：穿书通道、场景、地点和人物",
        numbers: 1,
        shape: {
            code: string("英文代号"),
            label: string("栏目名"),
            project: string("作品名"),
            title: text("标题"),
            body: text("正文"),
            portal: image("开场大图，替代文字会显示成图注"),
            buildCode: string("场景一栏的小字"),
            buildTitle: text("场景一栏的标题"),
            kingdom: image("场景宽图，替代文字会显示成图注"),
            places: list("地点", { name: string("名称"), meaning: string("含义") }),
            buildBody: text("场景说明"),
            charactersCode: string("人物一栏的英文代号"),
            charactersLabel: string("人物一栏的名称"),
            characters: list("人物", {
                name: string("姓名"),
                role: string("身份"),
                paragraphs: lines("介绍，每段"),
                image: image("人物图")
            })
        }
    }),
    global: block({
        label: "海外案例",
        description: "可以转动的海报环",
        numbers: 1,
        shape: {
            ...heading,
            lead: text("导语"),
            posters: list("海报", { title: string("片名"), image: image("海报") }, { min: 3 })
        }
    }),
    mcn: block({
        label: "品牌 AI 运营",
        description: "账号主页截图、服务内容和合作目标",
        numbers: 1,
        shape: {
            ...heading,
            accounts: list("账号", { title: string("账号说明"), image: image("主页截图") }, { min: 3, max: 5 }),
            servicesTitle: string("服务一栏的标题"),
            services: list("服务内容", { items: lines("一组服务") }),
            goalLabel: string("合作目标一栏的标题"),
            goalBefore: string("合作目标：前半句"),
            goalHighlight: string("合作目标：强调的部分"),
            goalAfter: string("合作目标：后半句")
        }
    }),
    culture: block({
        label: "公司与团队",
        description: "公司概况、企业文化和活动照片",
        numbers: 1,
        shape: {
            ...heading,
            overviewLabel: string("概况的小字"),
            overviewTitle: text("概况的标题"),
            paragraphs: lines("概况正文，每段"),
            valuesLabel: string("企业文化的小字"),
            values: lines("企业文化"),
            moments: list("活动", {
                title: string("标题"),
                note: text("补充说明，可留空"),
                pictures: images("照片", 4)
            })
        }
    }),
    education: block({
        label: "校企共创与合作伙伴",
        description: "合作院校、活动照片、三项优势，以及合作伙伴标志",
        numbers: 2,
        shape: {
            ...heading,
            lead: text("导语"),
            schools: list("院校", { name: string("校名"), image: image("校徽") }, { max: 3 }),
            activities: list("活动", {
                title: string("标题"),
                note: text("补充说明，可留空"),
                pictures: images("照片", 4)
            }),
            benefits: list("优势", { title: string("标题"), text: text("说明") }, { max: 3 }),
            partnersCode: string("合作伙伴的英文代号"),
            partnersLabel: string("合作伙伴的栏目名"),
            partnersTitle: text("合作伙伴的标题"),
            partners: list("合作伙伴", {
                name: string("名称"),
                image: image("标志（透明底）"),
                scale: number("缩放，默认 1", 1)
            })
        }
    }),
    contact: block({
        label: "合作洽谈",
        description: "联系人、邮箱和企业微信二维码",
        numbers: 1,
        shape: {
            ...heading,
            services: lines("合作方向"),
            company: string("公司名称"),
            person: string("联系人"),
            role: string("职务"),
            email: string("邮箱"),
            wecom: url("企业微信客服链接，二维码按它生成"),
            wecomCta: string("企业微信按钮上的字"),
            wecomHint: string("二维码下的说明")
        }
    })
};

export type BlockName = keyof typeof blocks;
export type BlockData<N extends BlockName> = Data<(typeof blocks)[N]["shape"]>;
export type PageBlock = { [N in BlockName]: { key: string; type: N; number: number; data: BlockData<N> } }[BlockName];
