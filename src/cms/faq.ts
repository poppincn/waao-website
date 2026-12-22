import type { BlockData } from "./blocks";

/** 写了回答的问题。没写回答的先不显示，也不写进结构化数据 */
export const answered = (items: BlockData<"faq">["items"]) =>
    items.filter(({ question, answer }) => question && answer);
