// 给代理授权的那一页。EmDash 自带的是英文，并把结构、全站导出、管理员这些不开放的权限也列出来让人选；
// 这里只换文字、样式和权限清单，表单字段、按钮和防误点的脚本照旧用它的
import type { APIContext, MiddlewareNext } from "astro";
import { record } from "../activity";
import styles from "./consent.css?raw";
import { identity } from "./identity";

export const consentPath = "/_emdash/oauth/authorize";

// 没得选的：读取是最低要求，审核工具本身不改内容
const always = ["content:read", "media:read", "schema:read", "settings:read", "mcp:tools"];
const optional = ["content:write", "media:write", "settings:manage"];
const offered = [...always, ...optional].join(" ");

interface Texts {
    replace: [string, string][];
    returnTo: (host: string) => string;
    read: string;
    // 和 optional 一一对应：标题与说明
    optional: [string, string][];
}

export const zh: Texts = {
    replace: [
        ['<html lang="en">', '<html lang="zh-CN">'],
        ["<title>Authorize Application — EmDash</title>", "<title>给代理授权 - 哇奥文化官网后台</title>"],
        ["<title>Authorization Error — EmDash</title>", "<title>授权没有成功 - 哇奥文化官网后台</title>"],
        ["<h1>Authorize Application</h1>", "<h1>允许这个代理编辑官网？</h1>"],
        ["<h1>Authorization Error</h1>", "<h1>授权没有成功</h1>"],
        ["Signed in as", "你的账号："],
        ["<h2>Permissions requested</h2>", "<h2>允许它</h2>"],
        [">Deny<", ">拒绝<"],
        [">Approve<", ">允许<"],
        ["Approve is available once this page's script runs.", "页面加载完就能点「允许」。"],
        ["Unknown client application.", "这个代理还没有登记，请在代理那边重新连接。"],
        ["Invalid or missing CSRF token. Please try again.", "这一页已经过期，请在代理那边重新连接。"]
    ],
    returnTo: host => `授权后回到 ${host}`,
    read: "查看内容、媒体和设置",
    optional: [
        ["起草页面和文章", "改动存成草稿，同事在「审核」里通过后才上线"],
        ["上传图片和视频", "传到媒体库，用到草稿里"],
        ["修改站点设置", "管理员把这个代理改成「可直接发布」后才有效"]
    ]
};

export const en: Texts = {
    replace: [
        [" — EmDash</title>", "</title>"],
        ["<h1>Authorize Application</h1>", "<h1>Let this agent edit the site?</h1>"],
        ["<h2>Permissions requested</h2>", "<h2>Allow it to</h2>"]
    ],
    returnTo: host => `Returns to ${host} afterwards`,
    read: "View content, media and settings",
    optional: [
        ["Draft pages and articles", "Changes stay in drafts until a colleague approves them in Review"],
        ["Upload images and videos", "Files go to the media library for use in drafts"],
        ["Change site settings", "Only takes effect after an administrator sets this agent to Publish"]
    ]
};

/** 和后台一样：先看后台里选过的语言，再看浏览器的 */
function textsFor({ request, cookies }: APIContext): Texts {
    const chosen = cookies.get("emdash-locale")?.value ?? request.headers.get("accept-language") ?? "zh";
    return chosen.startsWith("zh") ? zh : en;
}

const escape = (text: string) => text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

/** EmDash 只写了登记号，名字要另外查 */
async function nameOf({ locals, url }: APIContext): Promise<string> {
    const id = url.searchParams.get("client_id") ?? "";
    const client = await locals.emdash.db
        .selectFrom("_emdash_oauth_clients")
        .select("name")
        .where("id", "=", id)
        .executeTakeFirst();
    return client?.name || id;
}

/** 名字是代理自己报的，谁都能自称 Claude，所以把授权后回到哪个网站也写出来 */
async function clientOf(context: APIContext, texts: Texts): Promise<string> {
    const { url } = context;
    const target = url.searchParams.get("redirect_uri") ?? "";
    const host = URL.canParse(target) ? new URL(target).host : target;
    return `<strong>${escape(await nameOf(context))}</strong><br>${escape(texts.returnTo(host))}`;
}

function translate(html: string, texts: Texts, client: string): string {
    const list = [
        ...always.map(scope => `<input type="hidden" name="scope" value="${scope}">`),
        "<ul>",
        `<li><label><input type="checkbox" checked disabled><span>${texts.read}</span></label></li>`,
        ...texts.optional.map(
            ([title, note], index) =>
                `<li><label><input type="checkbox" name="scope" value="${optional[index]}" checked><span>${title}<small>${note}</small></span></label></li>`
        ),
        "</ul>"
    ].join("\n");
    return texts.replace
        .reduce((text, [from, to]) => text.replaceAll(from, to), html)
        .replace(/(<p class="client-id">).*?(<\/p>)/s, (_, open: string, close: string) => open + client + close)
        .replace(/<ul>.*?<\/ul>/s, () => list)
        .replace(/<style>.*?<\/style>/s, () => `<style>${styles}</style>`);
}

export async function consent(context: APIContext, next: MiddlewareNext): Promise<Response> {
    const { request, url } = context;
    // 提交时 EmDash 只认地址里列出的权限，所以先把地址改成这几项
    if (request.method === "GET" && url.searchParams.get("scope") !== offered) {
        const target = new URL(url);
        target.searchParams.set("scope", offered);
        return new Response(null, {
            status: 302,
            headers: { Location: target.pathname + target.search, "Cache-Control": "no-store" }
        });
    }
    const response = await next();
    const { emdash, user } = context.locals;
    // 点了「允许」才会带着授权码回到代理那边
    if (request.method === "POST" && user && response.headers.get("location")?.includes("code=")) {
        const me = { id: user.id, name: user.name, role: user.role };
        const title = await nameOf(context);
        await identity.run({ emdash, user: me }, () => record("agent-connect", { title }));
    }
    if (!response.headers.get("content-type")?.startsWith("text/html")) return response;
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    const texts = textsFor(context);
    const html = translate(await response.text(), texts, await clientOf(context, texts));
    return new Response(html, { status: response.status, headers });
}

/** 公布给代理看的权限清单。EmDash 列的是全部，官网只开放上面这几项，多列的会让代理去申请拿不到的权限 */
export async function metadata(next: MiddlewareNext): Promise<Response> {
    const response = await next();
    if (!response.ok) return response;
    const body = (await response.json()) as Record<string, unknown>;
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return Response.json({ ...body, scopes_supported: [...always, ...optional] }, { headers });
}
