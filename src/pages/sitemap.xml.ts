import type { APIRoute } from "astro";
import { articlesPath, loadSitemap } from "../cms/content";
import { localeInfo, locales } from "../i18n/locales";
import { siteUrl } from "../lib/site-env";

export const GET: APIRoute = async () => {
    const entries = await loadSitemap();
    const latest = entries.map(entry => entry.lastModified).sort();
    const articles = {
        lastModified: latest[latest.length - 1],
        paths: Object.fromEntries(locales.map(locale => [locale, articlesPath(locale)]))
    };
    const urls = [...entries, ...(latest.length ? [articles] : [])].flatMap(({ lastModified, paths }) => {
        const versions = locales.flatMap(locale => (paths[locale] ? [{ locale, path: encodeURI(paths[locale]) }] : []));
        return versions.map(({ path }) =>
            [
                "  <url>",
                `    <loc>${siteUrl}${path}</loc>`,
                `    <lastmod>${lastModified.slice(0, 10)}</lastmod>`,
                ...versions.map(
                    other =>
                        `    <xhtml:link rel="alternate" hreflang="${localeInfo[other.locale].htmlLang}" href="${siteUrl}${other.path}" />`
                ),
                "  </url>"
            ].join("\n")
        );
    });
    return new Response(
        [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
            ...urls,
            "</urlset>",
            ""
        ].join("\n"),
        { headers: { "Content-Type": "application/xml; charset=utf-8" } }
    );
};
