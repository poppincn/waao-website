// llms.txt：给 AI 看的网站目录，格式见 https://llmstxt.org
import { brandName, company, studio } from "../../content/brand";
import { defaultLocale, localeInfo, locales } from "../../i18n/locales";
import type { Listed } from "../content";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export function llmsTxt(items: Listed[], siteUrl: string): string {
    const home = items.find(({ locale, path }) => locale === defaultLocale && path === "/");
    const link = ({ title, path, head }: Listed) => {
        const description = oneLine(head.description);
        return `- [${oneLine(title)}](${siteUrl}${encodeURI(path)})${description ? `: ${description}` : ""}`;
    };
    const sections = locales.flatMap(locale => {
        const own = items.filter(item => item.locale === locale);
        return own.length ? [`## ${localeInfo[locale].name}`, "", ...own.map(link), ""] : [];
    });
    return [
        `# ${brandName}`,
        "",
        ...(home?.head.description ? [`> ${oneLine(home.head.description)}`, ""] : []),
        `${company.legalName}（${company.aliases.join("、")}）的官方网站。自研的 AI 视频创作平台是 ${studio.name}：${studio.url}`,
        "",
        ...sections
    ].join("\n");
}
