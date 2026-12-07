export const locales = ["zh-Hans", "zh-Hant", "en", "ja"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "zh-Hans";

interface LocaleInfo {
    // 写进 <html lang> 与 hreflang 的语言标签
    htmlLang: string;
    ogLocale: string;
    // 语言切换里显示的短名与全名
    short: string;
    name: string;
}

export const localeInfo: Record<Locale, LocaleInfo> = {
    "zh-Hans": { htmlLang: "zh-CN", ogLocale: "zh_CN", short: "简", name: "简体中文" },
    "zh-Hant": { htmlLang: "zh-TW", ogLocale: "zh_TW", short: "繁", name: "繁體中文" },
    en: { htmlLang: "en", ogLocale: "en_US", short: "EN", name: "English" },
    ja: { htmlLang: "ja", ogLocale: "ja_JP", short: "日", name: "日本語" }
};

// 简体中文在根路径，其余语言各占一级目录：/zh-Hant/、/en/、/ja/
export function localePath(locale: Locale): string {
    return locale === defaultLocale ? "/" : `/${locale}/`;
}

export function localeFromPath(pathname: string): Locale {
    const first = pathname.split("/").filter(Boolean)[0];
    return locales.find(locale => locale !== defaultLocale && locale === first) ?? defaultLocale;
}
