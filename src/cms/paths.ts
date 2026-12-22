// 网页地址与后台内容之间的换算。服务器和后台页面都用
import { defaultLocale, localePath, locales, type Locale } from "../i18n/locales";

export const homeSlug = "home";

// 地址里的前缀：/ 是简体中文，/en/ 等是其余语言。认不出的第一段当成页面自己的地址
export function splitPath(path: string | undefined): { locale: Locale; slug: string } {
    const parts = (path ?? "").split("/").filter(Boolean);
    const locale = locales.find(item => item !== defaultLocale && item === parts[0]);
    return { locale: locale ?? defaultLocale, slug: parts.slice(locale ? 1 : 0).join("/") };
}

export const pagePath = (locale: Locale, slug: string) =>
    slug === homeSlug ? localePath(locale) : `${localePath(locale)}${slug}`;
export const articlesPath = (locale: Locale) => `${localePath(locale)}articles`;
export const articlePath = (locale: Locale, slug: string) => `${articlesPath(locale)}/${slug}`;
export const feedPath = (locale: Locale) => `${localePath(locale)}rss.xml`;
