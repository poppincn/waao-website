// 后台存的区块换成页面组件要的数据。服务器渲染页面、浏览器里编辑页面都用它
import { blocks as blockTypes, type BlockData, type BlockName, type PageBlock } from "./blocks";
import { decode, type Context } from "./fields";

export type BlockRow = Record<string, unknown> & { _type: string; _key: string };

/** 按顺序编号。decoded 是编辑页面时用的：没改过的区块沿用上次换好的数据，不重新渲染 */
export function toPageBlocks(value: unknown, context: Context, decoded?: WeakMap<BlockRow, unknown>): PageBlock[] {
    let next = 1;
    return (Array.isArray(value) ? (value as BlockRow[]) : []).flatMap(row => {
        const type = row._type as BlockName;
        const definition = blockTypes[type];
        if (!definition) return [];
        const number = next;
        const data = decoded?.get(row) ?? decode(definition.shape, row, context);
        decoded?.set(row, data);
        next += definition.numbers;
        // 没有合作伙伴时那一栏不显示，也不占编号
        if (type === "education" && !(data as BlockData<"education">).partners.length) next--;
        return [{ key: String(row._key), type, number, data } as PageBlock];
    });
}

/** 首页以外的「合作洽谈」留空的栏目沿用首页的，联系方式改一处就够 */
export function inheritContact(blocks: PageBlock[], front: PageBlock[]): PageBlock[] {
    const source = front.find(block => block.type === "contact")?.data;
    if (!source) return blocks;
    return blocks.map(block => {
        if (block.type !== "contact") return block;
        const own = Object.entries(block.data).filter(([, value]) => value.length);
        return { ...block, data: { ...source, ...Object.fromEntries(own) } };
    });
}
