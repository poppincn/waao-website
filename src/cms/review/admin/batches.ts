import { localeInfo, locales, type Locale } from "../../../i18n/locales";
import type { StoredSubmission } from "../submissions";
import { t } from "./strings";

/** 一次提交的几篇内容（多是同一页的几种语言） */
export type Batch = [StoredSubmission, ...StoredSubmission[]];

export function batchesOf(submissions: StoredSubmission[]): Batch[] {
    const batches = new Map<string, Batch>();
    for (const submission of submissions) {
        const batch = batches.get(submission.batch);
        if (batch) batch.push(submission);
        else batches.set(submission.batch, [submission]);
    }
    // 几种语言一起提交时，按网站的语言顺序排
    for (const batch of batches.values())
        batch.sort((a, b) => locales.indexOf(a.locale as Locale) - locales.indexOf(b.locale as Locale));
    return [...batches.values()];
}

export const authorOf = ({ agent, by }: StoredSubmission) =>
    agent ? t.via(agent.name || t.unnamed, by.name) : by.name;
export const languageName = (locale: string) => localeInfo[locale as Locale]?.name ?? locale;
export const languageOf = ({ locale }: StoredSubmission) => languageName(locale);
