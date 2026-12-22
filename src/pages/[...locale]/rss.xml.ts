// 文章订阅：/rss.xml 是简体中文，/en/rss.xml 等是其余语言
import type { APIRoute } from "astro";
import { loadArticles } from "../../cms/content";
import { articlesPath, feedPath, splitPath } from "../../cms/paths";
import { messages } from "../../i18n";
import { localeInfo } from "../../i18n/locales";
import { siteUrl } from "../../lib/site-env";

const escape = (text: string) => text.replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`);

export const GET: APIRoute = async ({ params, locals }) => {
    const { locale, slug } = splitPath(params.locale);
    const list = slug ? null : await loadArticles(locale, locals.emdash, { limit: 20 });
    if (!list) return new Response(null, { status: 404 });
    const { articles: t, meta } = messages[locale];
    const absolute = (path: string) => escape(siteUrl + encodeURI(path));
    const items = list.articles.map(({ href, title, excerpt, category, date }) =>
        [
            "    <item>",
            `      <title>${escape(title)}</title>`,
            `      <link>${absolute(href)}</link>`,
            `      <guid>${absolute(href)}</guid>`,
            ...(excerpt ? [`      <description>${escape(excerpt)}</description>`] : []),
            ...(category ? [`      <category>${escape(category.label)}</category>`] : []),
            ...(date ? [`      <pubDate>${new Date(date.iso).toUTCString()}</pubDate>`] : []),
            "    </item>"
        ].join("\n")
    );
    return new Response(
        [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
            "  <channel>",
            `    <title>${escape(`${t.title} - ${meta.siteName}`)}</title>`,
            `    <link>${absolute(articlesPath(locale))}</link>`,
            `    <description>${escape(t.description)}</description>`,
            `    <language>${localeInfo[locale].htmlLang}</language>`,
            `    <atom:link href="${absolute(feedPath(locale))}" rel="self" type="application/rss+xml" />`,
            ...items,
            "  </channel>",
            "</rss>",
            ""
        ].join("\n"),
        { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } }
    );
};
