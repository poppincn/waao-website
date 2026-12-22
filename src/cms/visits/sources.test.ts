import { describe, expect, it } from "vitest";
import { describeSource, direct, isRobot, robotKind, robotOf, sourceOf } from "./sources";

const from = (referrer: string, campaign = "", userAgent = "Mozilla/5.0") =>
    sourceOf({ referrer, campaign, userAgent });

describe("访客从哪里来", () => {
    it.each([
        ["https://chatgpt.com/", "chatgpt"],
        ["https://www.doubao.com/chat/1", "doubao"],
        ["https://chat.baidu.com/search", "wenxin"],
        ["https://m.baidu.com/s?wd=哇奥", "baidu"],
        ["https://www.google.com.hk/", "google"],
        ["https://gemini.google.com/app", "gemini"],
        ["https://copilot.microsoft.com/", "copilot"],
        ["https://www.bing.com/search", "bing"],
        ["https://t.co/abc", "x"],
        ["https://www.linkedin.com/feed", "linkedin"]
    ])("%s 是 %s", (referrer, id) => expect(from(referrer)).toBe(id));

    it("名字只是相似的不算，写它自己的域名", () => {
        expect(from("https://notbaidu.com/")).toBe("notbaidu.com");
        expect(from("https://www.example.com/a?b=1")).toBe("example.com");
    });

    it("地址里写明的来源优先，认不出的不采用", () => {
        expect(from("", "chatgpt.com")).toBe("chatgpt");
        expect(from("https://www.google.com/", "newsletter")).toBe("google");
        expect(from("", "newsletter")).toBe(direct);
    });

    it("微信里打开的没有来源网址，看浏览器标识", () => {
        expect(from("", "", "Mozilla/5.0 iPhone MicroMessenger/8.0")).toBe("wechat");
        expect(from("https://www.zhihu.com/", "", "MicroMessenger/8.0")).toBe("zhihu");
    });

    it("乱填的来源算直接打开", () => {
        expect(from("not a url")).toBe(direct);
        expect(from("https://" + "a".repeat(120) + ".com/")).toBe(direct);
    });

    it("名字按界面语言显示", () => {
        expect(describeSource("doubao", true)).toEqual({ name: "豆包", kind: "ai" });
        expect(describeSource("doubao", false)).toEqual({ name: "Doubao", kind: "ai" });
        expect(describeSource("example.com", true)).toEqual({ name: "example.com", kind: "site" });
    });
});

describe("爬虫", () => {
    it("认得出是哪一个，分成 AI 和搜索引擎", () => {
        const agent =
            "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; OAI-SearchBot/1.0; +https://openai.com)";
        expect(robotOf(agent)).toBe("OAI-SearchBot");
        expect(robotKind("OAI-SearchBot")).toBe("ai");
        expect(robotOf("Mozilla/5.0 (compatible; Baiduspider/2.0)")).toBe("Baiduspider");
        expect(robotKind("Baiduspider")).toBe("search");
        expect(robotOf("Mozilla/5.0 (Macintosh) Safari/605")).toBeUndefined();
    });

    it("名单以外的自动化工具也不算访客", () => {
        expect(isRobot("Mozilla/5.0 HeadlessChrome/140")).toBe(true);
        expect(isRobot("")).toBe(true);
        expect(isRobot("Mozilla/5.0 (iPhone) MicroMessenger/8.0")).toBe(false);
    });
});
