import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import { messages } from "./i18n";
import { localeInfo, type Locale } from "./i18n/locales";

export { locales, localePath, localeInfo, defaultLocale } from "./i18n/locales";

export interface Rendered {
    html: string;
    lang: string;
    title: string;
    description: string;
    siteName: string;
}

// 预渲染脚本按语言调用，拿到正文 HTML 与 <head> 需要的文字
export function render(locale: Locale): Rendered {
    const t = messages[locale];
    const html = renderToString(
        <StrictMode>
            <App locale={locale} />
        </StrictMode>
    );
    return {
        html,
        lang: localeInfo[locale].htmlLang,
        title: t.meta.title,
        description: t.meta.description,
        siteName: t.meta.siteName
    };
}
