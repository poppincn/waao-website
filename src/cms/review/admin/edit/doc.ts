// 正在编辑的一页，以及对它的每一种改动。都返回新的一份，没动的部分保持原样：撤销靠它，页面那边也靠它知道哪几块要重新渲染
import { blocks, version, type BlockName } from "../../../blocks";
import { fieldsOf } from "../../../fields";
import type { Path } from "../../../edit/protocol";
import type { BlockRow } from "../../../page-blocks";

export interface Doc {
    title: string;
    description: string;
    blocks: BlockRow[];
}

type Node = Record<string | number, unknown>;

export function setIn<T>(value: T, [step, ...rest]: Path, next: unknown): T {
    if (step === undefined) return next as T;
    const inner = setIn((value as Node | undefined)?.[step], rest, next);
    if (Array.isArray(value)) return value.with(step as number, inner) as T;
    return { ...value, [step]: inner };
}

export function move<T>(list: T[], from: number, to: number): T[] {
    if (to < 0 || to >= list.length) return list;
    const next = list.toSpliced(from, 1);
    return next.toSpliced(to, 0, list[from]!);
}

const newKey = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);

export const copyOf = (row: BlockRow): BlockRow => ({ ...structuredClone(row), _key: newKey() });

/** 表单里这个字段的输入框，从页面上点过来时靠它找到 */
export const fieldId = (path: Path) => `edit-${path.join("-")}`;

/** 新区块。列表先放好最少要有的几项，照着填就行 */
export function newBlock(type: BlockName): BlockRow {
    const lists = fieldsOf(blocks[type].shape).filter(field => field.type === "repeater");
    return {
        _type: type,
        _version: version,
        _key: newKey(),
        ...Object.fromEntries(
            lists.map(({ slug, validation }) => [
                slug,
                Array.from({ length: Math.max(1, Number(validation?.minItems ?? 0)) }, () => ({}))
            ])
        )
    };
}

const names = ["title", "name", "question", "project", "label"];

/** 一块或一项内容里能当名字的那段字，用来在列表里认出它 */
export function summaryOf(value: Record<string, unknown>): string {
    const shown = [...names, ...Object.keys(value).filter(key => !key.startsWith("_"))]
        .map(key => value[key])
        .find((text): text is string => typeof text === "string" && text.trim() !== "");
    return shown?.replace(/\s+/g, " ") ?? "";
}

export interface History {
    doc: Doc;
    past: Doc[];
    future: Doc[];
    // 上一次改的是哪一处、什么时候。接连打字算一步
    last?: { at: number; where: string };
}

const pause = 1000;
const most = 100;

export function change(history: History, doc: Doc, where: string, now = Date.now()): History {
    const { last } = history;
    const joined = where !== "" && last?.where === where && now - last.at < pause;
    return {
        doc,
        past: joined ? history.past : [...history.past, history.doc].slice(-most),
        future: [],
        last: { at: now, where }
    };
}

export function undo({ doc, past, future }: History): History {
    const previous = past.at(-1);
    return previous ? { doc: previous, past: past.slice(0, -1), future: [doc, ...future] } : { doc, past, future };
}

export function redo({ doc, past, future }: History): History {
    const [next, ...rest] = future;
    return next ? { doc: next, past: [...past, doc], future: rest } : { doc, past, future };
}
