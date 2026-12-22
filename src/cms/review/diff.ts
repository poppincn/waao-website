// 把一篇内容的「线上版」和「草稿」比成一处一处的改动。每一处都能单独去掉，去掉后剩下的才发布
import { schema } from "../../../cms/schema";
import { blocks as blockTypes, type BlockName } from "../blocks";
import { fieldsOf, type FieldDefinition } from "../fields";

export type Row = Record<string, unknown>;

export interface Change {
    id: string;
    label: string;
    kind: "text" | "image" | "video" | "rich" | "rows" | "order" | "block";
    before: unknown;
    after: unknown;
    // 改动所在的区块，新增和删除整块时用来显示内容
    fields?: FieldDefinition[];
    /** 在草稿上撤掉这一处 */
    undo: (draft: Row) => void;
}

export interface Group {
    key: string;
    label: string;
    changes: Change[];
}

interface Field {
    slug: string;
    label: string;
    type: string;
    validation?: unknown;
}

const isRow = (value: unknown): value is Row => typeof value === "object" && value !== null && !Array.isArray(value);
const rowsOf = (value: unknown) => (Array.isArray(value) ? (value as unknown[]).filter(isRow) : []);

/** 栏目名后面括号里的是填写说明，这里用不着 */
export const shortLabel = (label: string) => label.replace(/（.*）$/, "");

/** 图片和视频存的是一整条媒体信息，只看是哪个文件、替代文本是什么 */
export function mediaOf(value: unknown): { key: string; src: string; alt: string } | null {
    if (!isRow(value)) return null;
    const key = isRow(value.meta) && typeof value.meta.storageKey === "string" ? value.meta.storageKey : "";
    const src = typeof value.src === "string" ? value.src : "";
    return key || src ? { key, src, alt: typeof value.alt === "string" ? value.alt : "" } : null;
}

// 空文字、null 和没填是一回事；键的先后不算改动
function canonical(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(canonical);
    if (!isRow(value)) return value === "" || value === null ? undefined : value;
    const media = mediaOf(value);
    if (media) return media;
    const entries = Object.entries(value).flatMap(([key, item]) => {
        const next = canonical(item);
        return next === undefined ? [] : [[key, next] as const];
    });
    return Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)));
}

const print = (value: unknown) => JSON.stringify(canonical(value)) ?? "";
export const same = (a: unknown, b: unknown) => print(a) === print(b);

const isVideo = (field: Field) => JSON.stringify(field.validation ?? "").includes("video/");
const kindOf = (field: Field): Change["kind"] =>
    field.type === "image" ? (isVideo(field) ? "video" : "image") : field.type === "portableText" ? "rich" : "text";
export const subFieldsOf = (field: Field) =>
    (field.validation as { subFields?: FieldDefinition[] } | undefined)?.subFields ?? [];

/** 逐栏比较。find 从草稿里找到这一栏所在的那一行，撤掉改动时用 */
function compareFields(
    fields: Field[],
    live: Row,
    draft: Row,
    id: string,
    prefix: string,
    find: (draft: Row) => Row | undefined
): Change[] {
    return fields.flatMap((field): Change[] => {
        const { slug } = field;
        const [before, after] = [live[slug], draft[slug]];
        if (same(before, after)) return [];
        const label = prefix + shortLabel(field.label);
        const undo = (root: Row) => {
            const row = find(root);
            if (row) row[slug] = before ?? null;
        };
        if (field.type !== "repeater")
            return [{ id: `${id}.${slug}`, label, kind: kindOf(field), before, after, undo }];

        const [old, now] = [rowsOf(before), rowsOf(after)];
        const sorted = (rows: Row[]) => rows.map(print).sort().join("\n");
        // 条数变了或只是换了顺序，就整组一起看；否则细到每一条的每一栏
        if (old.length !== now.length || sorted(old) === sorted(now))
            return [{ id: `${id}.${slug}`, label, kind: "rows", before, after, fields: subFieldsOf(field), undo }];
        return now.flatMap((row, index) =>
            compareFields(
                subFieldsOf(field),
                old[index]!,
                row,
                `${id}.${slug}.${index}`,
                `${label} ${index + 1} · `,
                root => rowsOf(find(root)?.[slug])[index]
            )
        );
    });
}

const keyOf = (block: Row) => String(block._key);
const definitionOf = (block: Row) => blockTypes[block._type as BlockName] as (typeof blockTypes)[BlockName] | undefined;
export const blockLabel = (block: Row) => definitionOf(block)?.label ?? String(block._type);
export const blockFields = (block: Row) => (definitionOf(block) ? fieldsOf(definitionOf(block)!.shape) : []);

/** 按 order 里的先后排；order 里没有的，跟在它原来的前一个后面 */
function arrange(list: Row[], order: string[]): Row[] {
    const known = list.filter(block => order.includes(keyOf(block)));
    const result = [...known].sort((a, b) => order.indexOf(keyOf(a)) - order.indexOf(keyOf(b)));
    list.forEach((block, index) => {
        if (order.includes(keyOf(block))) return;
        const previous = list[index - 1];
        result.splice(previous ? result.indexOf(previous) + 1 : 0, 0, block);
    });
    return result;
}

function compareBlocks(slug: string, live: Row[], draft: Row[]): Group[] {
    const before = new Map(live.map(block => [keyOf(block), block]));
    const after = new Map(draft.map(block => [keyOf(block), block]));
    const order = live.map(keyOf);
    const listOf = (root: Row) => rowsOf(root[slug]);
    const groups: Group[] = [];

    for (const [key, block] of after) {
        const old = before.get(key);
        const changes: Change[] = old
            ? compareFields(blockFields(block), old, block, `${slug}.${key}`, "", root =>
                  listOf(root).find(item => keyOf(item) === key)
              )
            : [
                  {
                      id: `${slug}.${key}`,
                      label: "",
                      kind: "block",
                      before: undefined,
                      after: block,
                      fields: blockFields(block),
                      undo: root => {
                          root[slug] = listOf(root).filter(item => keyOf(item) !== key);
                      }
                  }
              ];
        if (changes.length) groups.push({ key, label: blockLabel(block), changes });
    }
    for (const [key, block] of before) {
        if (after.has(key)) continue;
        const undo = (root: Row) => {
            const list = listOf(root);
            const previous = order
                .slice(0, order.indexOf(key))
                .reverse()
                .map(item => list.findIndex(other => keyOf(other) === item))
                .find(index => index >= 0);
            list.splice(previous === undefined ? 0 : previous + 1, 0, block);
            root[slug] = list;
        };
        const change: Change = {
            id: `${slug}.${key}`,
            label: "",
            kind: "block",
            before: block,
            after: undefined,
            fields: blockFields(block),
            undo
        };
        groups.push({ key, label: blockLabel(block), changes: [change] });
    }

    const kept = (list: Row[], other: Map<string, Row>) => list.map(keyOf).filter(key => other.has(key));
    if (kept(live, after).join() !== kept(draft, before).join())
        groups.push({
            key: `${slug}.order`,
            label: "",
            changes: [
                {
                    id: `${slug}.order`,
                    label: "",
                    kind: "order",
                    before: live,
                    after: draft,
                    undo: root => {
                        root[slug] = arrange(listOf(root), order);
                    }
                }
            ]
        });
    return groups;
}

/** live 为空表示这篇内容还没上线过 */
export function compare(collection: string, live: Row | null, draft: Row): Group[] {
    const definition = schema.collections.find(item => item.slug === collection);
    const fields: Field[] = definition?.fields ?? [];
    const plain = fields.filter(field => field.type !== "blocks");
    const slugField: Field = { slug: "_slug", label: "网页地址", type: "string" };
    const main = compareFields(
        // 只有改过地址的草稿才带着 _slug
        draft._slug === undefined ? plain : [slugField, ...plain],
        live ?? {},
        draft,
        collection,
        "",
        root => root
    );
    return [
        ...(main.length ? [{ key: collection, label: "", changes: main }] : []),
        ...fields
            .filter(field => field.type === "blocks")
            .flatMap(field => compareBlocks(field.slug, rowsOf(live?.[field.slug]), rowsOf(draft[field.slug])))
    ];
}

/** 去掉不要的几处，得到要发布的内容 */
export function without(draft: Row, groups: Group[], rejected: ReadonlySet<string>): Row {
    const result = structuredClone(draft);
    for (const { changes } of groups) for (const change of changes) if (rejected.has(change.id)) change.undo(result);
    return result;
}

// ---- 文字里具体改了哪几个字 ----

export interface Piece {
    text: string;
    changed: boolean;
}

const tokenize = (text: string) => text.match(/[\p{Script=Latin}\p{N}]+|\s+|[^]/gu) ?? [];

function longestCommon<T>(a: T[], b: T[], equal: (x: T, y: T) => boolean): [number, number][] {
    const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--)
        for (let j = b.length - 1; j >= 0; j--)
            table[i]![j] = equal(a[i]!, b[j]!)
                ? table[i + 1]![j + 1]! + 1
                : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    const pairs: [number, number][] = [];
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
        if (equal(a[i]!, b[j]!)) pairs.push([i++, j++]);
        else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++;
        else j++;
    }
    return pairs;
}

/** 返回改前、改后两段，标出各自不同的字。改动太多时整段都算，不标得支离破碎 */
export function diffText(before: string, after: string): [Piece[], Piece[]] {
    const [a, b] = [tokenize(before), tokenize(after)];
    const whole: [Piece[], Piece[]] = [
        before ? [{ text: before, changed: true }] : [],
        after ? [{ text: after, changed: true }] : []
    ];
    // 表格大小是两段长度的乘积，太长的文字不值得算
    if (a.length * b.length > 1_000_000) return whole;
    const pairs = longestCommon(a, b, Object.is);
    if (pairs.length < Math.max(a.length, b.length) * 0.4) return whole;
    const mark = (tokens: string[], kept: Set<number>) => {
        const pieces: Piece[] = [];
        tokens.forEach((text, index) => {
            const changed = !kept.has(index);
            const last = pieces.at(-1);
            if (last?.changed === changed) last.text += text;
            else pieces.push({ text, changed });
        });
        return pieces;
    };
    return [mark(a, new Set(pairs.map(([i]) => i))), mark(b, new Set(pairs.map(([, j]) => j)))];
}

export interface Paragraph {
    style: string;
    text: string;
    media: Row | null;
}

export function paragraphsOf(value: unknown): Paragraph[] {
    return rowsOf(value).map(block => {
        if (block._type === "block")
            return {
                style: String(block.listItem ?? block.style ?? "normal"),
                text: rowsOf(block.children)
                    .map(child => String(child.text ?? ""))
                    .join(""),
                media: null
            };
        const media = [block, block.image, block.asset].find(item => mediaOf(item)) as Row | undefined;
        return { style: String(block._type), text: String(block.alt ?? block.caption ?? ""), media: media ?? null };
    });
}

export type ParagraphChange =
    { type: "same"; count: number } | { type: "changed"; before: Paragraph | null; after: Paragraph | null };

/** 正文按段落比较，没改的几段合在一起 */
export function diffParagraphs(before: unknown, after: unknown): ParagraphChange[] {
    const [a, b] = [rowsOf(before), rowsOf(after)];
    const content = (block: Row) =>
        print({ ...block, _key: "", children: rowsOf(block.children).map(child => ({ ...child, _key: "" })) });
    const [left, right] = [a.map(content), b.map(content)];
    const [old, now] = [paragraphsOf(a), paragraphsOf(b)];
    const result: ParagraphChange[] = [];
    let [i, j] = [0, 0];
    for (const [nextI, nextJ] of [...longestCommon(left, right, Object.is), [a.length, b.length] as const]) {
        // 两个相同段落之间的，按先后一一对应，多出来的是新增或删除
        for (; i < nextI || j < nextJ;) {
            result.push({
                type: "changed",
                before: i < nextI ? old[i++]! : null,
                after: j < nextJ ? now[j++]! : null
            });
        }
        if (nextI === a.length) break;
        const last = result.at(-1);
        if (last?.type === "same") last.count++;
        else result.push({ type: "same", count: 1 });
        i++;
        j++;
    }
    return result;
}
