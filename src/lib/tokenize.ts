const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}、-〿＀-￯]/u;
// 不能出现在行首的标点并到前一个字上，开引号并到后一个字上
const closing = /[，。、！？：；」』）》〉…・,.!?:;)\]]/u;
const katakana = /[ァ-ヺー]$/;
// 片假名的词连成一块，不从中间换行；再长就分开，免得在手机上比屏幕还宽
const longest = 8;
const opening = /[「『（《〈([]/u;

// 把一行字切成动画单位：中日文逐字（片假名逐词），拉丁文逐词（连同后面的空格）。
// 切法完全确定，服务端与浏览器结果一致，不会出现水合差异。
export function tokenize(text: string): string[] {
    const tokens: string[] = [];
    let pendingOpen = "";
    let latinOpen = false;
    for (const char of text) {
        const last = tokens.length - 1;
        if (/\s/.test(char)) {
            if (last >= 0) tokens[last] += char;
            latinOpen = false;
        } else if (closing.test(char) && last >= 0) {
            tokens[last] += char;
        } else if (opening.test(char)) {
            pendingOpen += char;
            latinOpen = false;
        } else if (
            katakana.test(char) &&
            !pendingOpen &&
            last >= 0 &&
            katakana.test(tokens[last]!) &&
            tokens[last]!.length < longest
        ) {
            tokens[last] += char;
        } else if (cjk.test(char)) {
            tokens.push(pendingOpen + char);
            pendingOpen = "";
            latinOpen = false;
        } else if (latinOpen && last >= 0) {
            tokens[last] += char;
        } else {
            tokens.push(pendingOpen + char);
            pendingOpen = "";
            latinOpen = true;
        }
    }
    if (pendingOpen) tokens.push(pendingOpen);
    return tokens;
}
