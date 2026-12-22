// 界面文字：按钮、提示与读屏说明。页面与文章的内容在后台编辑，不在这里。
// 简体中文是原文，其余三种语言按它的结构逐条翻译（结构一致由 src/i18n/messages.test.ts 把关）
const zhHans = {
    meta: {
        siteName: "哇奥文化"
    },
    a11y: {
        skip: "跳到正文",
        home: "哇奥文化首页",
        nav: "主导航",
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
    nav: {
        works: "作品",
        contact: "合作洽谈"
    },
    missing: {
        title: "找不到这一页",
        text: "地址可能改过，或者这一页已经下线。",
        home: "回到首页"
    },
    hero: {
        scroll: "向下滚动"
    },
    global: {
        hint: "滚动或拖动旋转，点击查看海报",
        poster: "海报：{title}"
    },
    culture: {
        photo: "{title} · 照片 {index}"
    },
    education: {
        logo: "{name}校徽"
    },
    contact: {
        personLabel: "联系人",
        emailLabel: "邮箱",
        copy: "复制",
        copied: "已复制",
        wecomQr: "企业微信咨询二维码"
    },
    works: {
        view: "查看作品",
        synopsis: "剧情"
    },
    articles: {
        title: "文章",
        description: "哇奥文化的公司新闻、活动与获奖、行业观点。",
        all: "全部",
        empty: "还没有发布文章。",
        back: "全部文章",
        latest: "最新文章",
        previousPage: "上一页",
        nextPage: "下一页"
    },
    footer: {
        copyright: "© {year} 广州哇奥文化有限公司",
        backToTop: "回到顶部"
    },
    mobile: {
        consult: "咨询",
        swipeUp: "上滑进入",
        watchFull: "点按观看完整版",
        motionOn: "开启体感",
        deckHint: "左右滑动翻看",
        panHint: "倾斜手机或拖动，环顾整座王城",
        ringHint: "拖动转动海报环，点按看大图"
    }
};

export default zhHans;
