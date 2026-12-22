// 没发成功的原因。只记是哪一种，后台按界面语言说明（review/admin/strings.ts 的 reasons）
export type Reason =
    | "unreachable"
    | "refused"
    | "too-often"
    | "no-key"
    | "wecom-format"
    | "wecom-gone"
    | "indexnow-key"
    | "baidu-format"
    | "baidu-site"
    | "baidu-token"
    | "other-site";

export class Refusal extends Error {
    reason: Reason;
    // 对方返回的代码、网站名等，补在说明里
    detail: string;

    constructor(reason: Reason, detail = "") {
        super(detail ? `${reason}: ${detail}` : reason);
        this.reason = reason;
        this.detail = detail;
    }
}

/** 发一个请求出去；连不上、超时都算 unreachable，不把带密钥的地址写进错误里 */
export const post = (url: string, contentType: string, body: string): Promise<Response> =>
    fetch(url, {
        method: "POST",
        headers: { "Content-Type": contentType },
        body,
        signal: AbortSignal.timeout(20_000)
    }).catch(() => {
        throw new Refusal("unreachable");
    });
