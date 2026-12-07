import { createContext, useContext } from "react";
import { defaultLocale, type Locale } from "./locales";
import en from "./messages/en";
import ja from "./messages/ja";
import type { Messages } from "./messages/types";
import zhHans from "./messages/zh-Hans";
import zhHant from "./messages/zh-Hant";

export const messages: Record<Locale, Messages> = { "zh-Hans": zhHans, "zh-Hant": zhHant, en, ja };

export interface I18n {
    locale: Locale;
    t: Messages;
}

export const I18nContext = createContext<I18n>({ locale: defaultLocale, t: zhHans });

export function useI18n(): I18n {
    return useContext(I18nContext);
}

// 文案里的 {name} 占位符替换
export function format(template: string, values: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
