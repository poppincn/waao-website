// 内容上线、下线或换了地址之后，主动告诉搜索引擎，不用等它们自己来发现。
//   IndexNow  https://www.indexnow.org/documentation ：必应、Yandex、Naver 等共用，发一次就都收到
//   百度      搜索资源平台的「API 提交」，要先在那里验证网站、拿到接口地址
// （2026-12-22 核对）谷歌没有给普通网页用的推送接口，靠 sitemap.xml
import { defaultLocale, type Locale } from "../../i18n/locales";
import { post, Refusal, type Reason } from "./refusal";

export const engines = ["indexnow", "baidu"] as const;
export type Engine = (typeof engines)[number];

/** 网站上现在能打开、也允许收录的一个地址。version 随内容上线而变 */
export interface Address {
    path: string;
    locale: Locale;
    version: string;
}

/** 告诉过它的地址，以及当时的 version */
export type Told = Record<string, string>;

const chinese: ReadonlySet<Locale> = new Set([defaultLocale, "zh-Hant"]);

/**
 * 还没告诉它的地址。
 * IndexNow 要的是变化：新的、改过的、已经打不开的都算。
 * 百度只收新地址，重复推送会被减少名额，所以每个地址只推一次；它主要收中文网页，名额也有限，只给中文的
 */
export function untold(engine: Engine, now: Address[], told: Told): string[] {
    if (engine === "baidu")
        return now
            .filter(({ path, locale }) => chinese.has(locale) && told[path] === undefined)
            .map(({ path }) => path);
    const current = new Set(now.map(({ path }) => path));
    return [
        ...now.filter(({ path, version }) => told[path] !== version).map(({ path }) => path),
        ...Object.keys(told).filter(path => !current.has(path))
    ];
}

// 对方打开 https://<网站>/<密钥>.txt 核对请求是不是网站自己发的，所以它本来就是公开的，文件在 public/ 里
export const indexNowKey = "b7f0abc15da76a72f8f08e2735db7a50";

// 推送时每收下一批就交出来一批：中途出错，前面收下的也已经记上了，不会重复推送

export async function* tellIndexNow(siteUrl: string, paths: string[]): AsyncGenerator<string[]> {
    const response = await post(
        "https://api.indexnow.org/indexnow",
        "application/json; charset=utf-8",
        JSON.stringify({
            host: new URL(siteUrl).host,
            key: indexNowKey,
            urlList: paths.map(path => siteUrl + encodeURI(path))
        })
    );
    if (!response.ok) {
        const reason = response.status === 403 ? "indexnow-key" : response.status === 429 ? "too-often" : "refused";
        throw new Refusal(reason, String(response.status));
    }
    yield paths;
}

export interface BaiduAccess {
    site: string;
    token: string;
}

/** 从粘贴的接口调用地址里取出网站和 token。只存这两项，请求只会发给百度 */
export function baiduAccessOf(address: string): BaiduAccess | null {
    if (!URL.canParse(address)) return null;
    const { hostname, searchParams } = new URL(address);
    const [site, token] = [searchParams.get("site") ?? "", searchParams.get("token") ?? ""];
    const valid = /^(https?:\/\/)?[\w.:-]+\/?$/.test(site) && /^\w{8,64}$/.test(token);
    return hostname === "data.zz.baidu.com" && valid ? { site, token } : null;
}

export const siteHost = (site: string) => site.replace(/^https?:\/\//, "").replace(/\/.*$/, "");

interface BaiduAnswer {
    // 今天还能推几个
    remain?: number;
    not_same_site?: string[];
    message?: string;
}

const baiduReasons: Record<string, Reason> = { "site error": "baidu-site", "token is not valid": "baidu-token" };

/** 名额用完了就停，剩下的由调用的人改天再推 */
export async function* tellBaidu(
    { site, token }: BaiduAccess,
    siteUrl: string,
    paths: string[]
): AsyncGenerator<string[]> {
    // 一批超过当天剩余的名额时整批都不收，而剩多少要推过一次才知道，所以先推一个
    for (let [remain, rest] = [1, paths]; rest.length && remain > 0;) {
        const batch = rest.slice(0, Math.min(remain, 2000));
        // 照百度给的样子写，不把 site 里的斜杠转成 %2F。
        // 这个接口没有能用的 https 证书，只能走 http；token 只能用来推送这个网站的地址，被人拿到也做不了别的
        const response = await post(
            `http://data.zz.baidu.com/urls?site=${site}&token=${token}`,
            "text/plain",
            batch.map(path => siteUrl + encodeURI(path)).join("\n")
        );
        const answer = (await response.json().catch(() => ({}))) as BaiduAnswer;
        const { message = String(response.status) } = answer;
        if (message === "over quota") return;
        if (answer.remain === undefined) throw new Refusal(baiduReasons[message] ?? "refused", message);
        if (answer.not_same_site?.length) throw new Refusal("other-site", siteHost(site));
        yield batch;
        rest = rest.slice(batch.length);
        remain = answer.remain;
    }
}
