// 有稿件等待审核时，往企业微信群里发一张卡片，点开就是审核页。
// 用的是群里的「消息推送」（以前叫群机器人）：https://developer.work.weixin.qq.com/document/path/99110 （2026-12-22 核对）
import type { Submission } from "../review/submissions";
import { post, Refusal, type Reason } from "./refusal";

const host = "qyapi.weixin.qq.com";

/** 从粘贴的 Webhook 地址里取出 key。只存 key、地址自己拼，这样不管填了什么，消息都只会发给企业微信 */
export function keyOf(address: string): string | null {
    if (!URL.canParse(address)) return null;
    const url = new URL(address);
    const key = url.searchParams.get("key") ?? "";
    return url.hostname === host && /^[\w-]{16,64}$/.test(key) ? key : null;
}

export interface Card {
    title: string;
    // 谁提交的
    from: string;
    note: string;
    rows: { name: string; value: string }[];
    url: string;
}

// 卡片里的各项都是纯文字：标题和说明是同事或代理写的，用 markdown 的话里面的符号会变成链接或 @ 人
export const toMessage = ({ title, from, note, rows, url }: Card, source: string) => ({
    msgtype: "template_card",
    template_card: {
        card_type: "text_notice",
        source: { desc: source },
        main_title: { title, desc: from },
        ...(note ? { quote_area: { quote_text: note } } : {}),
        horizontal_content_list: rows.map(({ name, value }) => ({ keyname: name, value })),
        jump_list: [{ type: 1, title: "去审核", url }],
        card_action: { type: 1, url }
    }
});

// 一张卡片最多 6 行
const maxRows = 6;
const languages: Record<string, string> = { "zh-Hans": "简体", "zh-Hant": "繁体", en: "英文", ja: "日文" };

export function reviewCard(batch: Submission[], url: string): Card {
    const [first] = batch;
    const rows = batch.map(({ locale, title }) => ({ name: languages[locale] ?? locale, value: title }));
    const shown = rows.length > maxRows ? rows.slice(0, maxRows - 1) : rows;
    return {
        title: `${batch.length} 篇改动等待审核`,
        from: first!.agent ? `${first!.agent.name || "代理"}，由 ${first!.by.name} 授权` : `${first!.by.name} 提交`,
        note: first!.note,
        rows: shown === rows ? rows : [...shown, { name: "其他", value: `还有 ${rows.length - shown.length} 篇` }],
        url
    };
}

const reasons: Record<number, Reason> = { 93000: "wecom-gone", 45009: "too-often" };

export async function send(key: string, message: object): Promise<void> {
    const url = `https://${host}/cgi-bin/webhook/send?key=${encodeURIComponent(key)}`;
    const response = await post(url, "application/json", JSON.stringify(message));
    // 出错时状态码也是 200，要看 errcode
    const answer = (await response.json().catch(() => null)) as { errcode?: number } | null;
    if (answer?.errcode === 0) return;
    const code = answer?.errcode ?? response.status;
    throw new Refusal(reasons[code] ?? "refused", String(code));
}
