// 编辑页面时，外面的表单（src/cms/review/admin/edit）和里面的页面（Canvas.tsx）互相发的消息。
// 页面放在 iframe 里，宽度就是真实的屏幕宽度，手机版式也能直接看
import type { BlockRow } from "../page-blocks";

// 字段在区块里的位置，如 ["facts", 2, "title"]
export type Path = (string | number)[];

export interface Selection {
    key: string;
    // 空的表示整个区块
    path?: Path;
}

export type ToCanvas =
    // order 是全部区块的顺序，changed 只带改过的
    { type: "rows"; order: string[]; changed: BlockRow[] } | { type: "select"; selection: Selection | null };

export type FromCanvas =
    { type: "ready" } | { type: "select"; selection: Selection } | { type: "undo" } | { type: "redo" };

// 不能放在 /_emdash 下面：EmDash 禁止那里的页面被嵌进 iframe，同一个网站也不行。退出登录的检查在 src/middleware.ts
export const canvasPath = "/_canvas";
