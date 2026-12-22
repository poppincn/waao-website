import type { Locale } from "../src/i18n/locales.ts";
import en from "./home/en.json" with { type: "json" };
import ja from "./home/ja.json" with { type: "json" };
import zhHans from "./home/zh-Hans.json" with { type: "json" };
import zhHant from "./home/zh-Hant.json" with { type: "json" };

/** 建站时导入的四种语言首页 */
export const homes = { "zh-Hans": zhHans, "zh-Hant": zhHant, en, ja } satisfies Record<Locale, unknown>;
