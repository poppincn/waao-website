// 各区块用到的图片与视频。路径相对媒体根（开发时是本地 media/，构建后是 TOS 桶），
// 尺寸写在这里，页面先占好位置，图片加载时版面不跳动。
// 文案（替代文本、标题）在 src/i18n 里按同样的顺序给出。

export interface Picture {
    src: string;
    width: number;
    height: number;
}

const picture = (src: string, width: number, height: number): Picture => ({ src, width, height });

// 首屏放几秒的无声循环片段，点开卡片播放完整版（都由 scripts/films.ts 生成）
const film = (slug: string) => ({
    slug,
    video: `films/${slug}.mp4`,
    poster: picture(`films/${slug}.jpg`, 1080, 1920),
    loop: `films/${slug}-loop.mp4`,
    loopPoster: picture(`films/${slug}-loop.jpg`, 720, 1280)
});

export const films = [film("chinese-stories"), film("wasteland"), film("fantasy")];

export const platformWorkflow = [
    picture("platform/studio-1.webp", 1344, 831),
    picture("platform/studio-2.webp", 1528, 902)
];

// 原先的 02、03 两组与 01 的平台首页截图因版权问题撤下（负责人 12-10）
export const impactCases = [[picture("cases/01-tenth-loop.webp", 1740, 678)]];

export const journeySteps = [
    [picture("journey/office.webp", 1600, 1200), picture("journey/office-sign.webp", 1200, 900)],
    [picture("journey/content.webp", 475, 205)],
    [picture("journey/distribution.webp", 1200, 750)],
    [picture("journey/accounts.webp", 660, 435)]
];

export const world = {
    portal: picture("rosa/portal.webp", 1672, 941),
    kingdom: picture("rosa/kingdom.webp", 1672, 941),
    characters: [picture("rosa/caroline.webp", 1672, 941), picture("rosa/arthur.webp", 1672, 941)]
};

// 海报上的片名就是作品的正式名称，各语言一致
export const posters = [
    { title: "My Roommate Is a Time Traveler", image: picture("posters/01.webp", 581, 1034) },
    { title: "The Frozen Conqueror: Relics of War", image: picture("posters/02.webp", 1005, 1800) },
    { title: "The Wife He Destroyed", image: picture("posters/03.webp", 648, 1153) },
    { title: "Moonbound: The Rejected Alpha's Mate", image: picture("posters/04.webp", 720, 960) },
    { title: "Her Bodyguard, His Secret", image: picture("posters/05.webp", 553, 983) },
    { title: "Bride for Rent, Queen for Real", image: picture("posters/06.webp", 581, 1034) },
    { title: "The Conqueror's New World", image: picture("posters/07.webp", 1080, 1440) },
    { title: "She's the One They Begged For", image: picture("posters/08.webp", 720, 960) },
    { title: "Ashes of the Crown", image: picture("posters/09.webp", 720, 960) },
    { title: "Burn for You", image: picture("posters/10.webp", 1350, 1800) },
    { title: "Her Face, His Obsession", image: picture("posters/11.webp", 633, 1125) },
    { title: "The Crown's Debt: Reckoning", image: picture("posters/12.webp", 1005, 1800) }
];

export const mcnAccounts = [
    picture("mcn/01.webp", 474, 790),
    picture("mcn/02.webp", 471, 796),
    picture("mcn/03.webp", 474, 675),
    picture("mcn/04.webp", 460, 779)
];

// 「公司与团队」不放团队合影（负责人 12-07 要求删除），也不放客户签约合影（合影中有领导，12-10 删除）
export const cultureMoments = [
    [picture("culture/sharing-1.webp", 1500, 1125), picture("culture/sharing-2.webp", 1600, 1200)],
    [picture("culture/creation-1.webp", 1600, 1200), picture("culture/creation-2.webp", 1600, 738)],
    [picture("culture/cooperation-1.webp", 1280, 960), picture("culture/cooperation-2.webp", 1280, 960)],
    [
        picture("culture/contest-prelim.webp", 1444, 815),
        picture("culture/contest-1.webp", 1600, 1200),
        picture("culture/contest-2.webp", 1600, 737)
    ]
];

// 校企共创：创始人走进高校的公开课与 AIGC 学院培训，与 i18n 的 education.activities 一一对应
export const educationActivities = [
    [picture("education/gcc-lecture.webp", 1600, 1200)],
    [picture("education/scauzj-lecture.webp", 1600, 1200)],
    [picture("education/training-1.webp", 1600, 1200), picture("education/training-2.webp", 1600, 1200)]
];

// 校徽与 i18n 的 education.schools 一一对应。广州商学院与华南农业大学珠江学院取自两校官网的白色线稿，
// 按各自官网主色（#1e3282、#3d3bb8）上色；广州商学院官网的圆形校徽只有约 120 px，改用清晰的盾形校标
export const schools = [
    picture("schools/gcc.webp", 640, 640),
    picture("schools/scauzj.webp", 320, 320),
    picture("schools/gafa-visual.webp", 800, 800)
];

// 合作伙伴与平台：已去背景、裁到图形边缘（白底与黑底转透明，去掉水印、重复字样与附加徽章），
// 在卡片里按比例居中放下；实心方块类图标视觉上偏重，用 scale 略微缩小
export const partners: (Picture & { scale?: number })[] = [
    picture("partners/chongpangpang.webp", 520, 171),
    picture("partners/tanwan.webp", 262, 137),
    picture("partners/fantawild.webp", 520, 178),
    picture("partners/zhangyue.webp", 520, 153),
    { ...picture("partners/iqiyi.webp", 220, 220), scale: 0.92 },
    picture("partners/tiktok.webp", 159, 220),
    picture("partners/stardust.webp", 353, 86),
    picture("partners/jimeng.webp", 184, 220)
];
