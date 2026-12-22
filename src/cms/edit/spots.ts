// 在页面上找字段显示的位置，和反过来：从点到的位置找字段
import type { BlockRow } from "../page-blocks";
import { leavesOf, samePath, squash, type Leaf } from "./leaves";
import type { Path } from "./protocol";

export type Spot = Element | Text;

// 逐字动画的标题里，同样的字给读屏软件另写了一份，只算一次
const textOf = (node: Node) =>
    squash(
        ((node instanceof Element && node.querySelector(":scope > .sr-only")?.textContent) || node.textContent) ?? ""
    );

const copies = ".sr-only, [aria-hidden='true']";

/** 一段文字在这个区块里出现的全部位置，从上到下 */
function spotsOf(root: Element, text: string): Spot[] {
    const found: Spot[] = [];
    const visit = (element: Element) => {
        const inner = [...element.children].filter(child => !child.matches(copies));
        const before = found.length;
        for (const node of element.childNodes) {
            if (node instanceof Element) {
                if (inner.includes(node)) visit(node);
            } else if (node instanceof Text && node.length && element.childNodes.length > 1 && textOf(node) === text)
                found.push(node);
        }
        if (found.length === before && element !== root && textOf(element) === text) found.push(element);
    };
    visit(root);
    return found;
}

const mediaOf = (element: Element) =>
    element instanceof HTMLImageElement
        ? `${element.src} ${element.srcset}`
        : element instanceof HTMLVideoElement
          ? `${element.src} ${element.currentSrc} ${element.poster}`
          : "";

const mediaSpots = (root: Element, key: string) =>
    [...root.querySelectorAll("img, video")].filter(element => mediaOf(element).includes(key));

/** 几个字段内容相同时，按出现的先后对应 */
const nth = <T>(list: T[], index: number): T | undefined => list[Math.min(Math.max(index, 0), list.length - 1)];

/** 点到的那段字。盖在图上、不接点击的字（pointer-events: none）浏览器只会报下面的图，所以按位置找 */
function textUnder(root: Element, target: Element | undefined, x: number, y: number): Element | undefined {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const parent = node.parentElement!;
        if (
            node.data.trim() &&
            covers(node, x, y) &&
            (target?.contains(node) || getComputedStyle(parent).pointerEvents === "none") &&
            parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })
        )
            return parent;
    }
}

export function fieldAt(root: Element, row: BlockRow, x: number, y: number): { path: Path; spot: Spot } | undefined {
    const leaves = leavesOf(row);
    const stack = document.elementsFromPoint(x, y).filter(element => root.contains(element));
    const longest = Math.max(0, ...leaves.flatMap(({ texts }) => texts.map(({ length }) => length)));
    const byText = (text: string, hit: (spot: Spot) => boolean) => {
        const matches = leaves.filter(({ texts }) => texts.includes(text));
        if (!matches.length) return;
        const spots = spotsOf(root, text);
        const index = spots.findIndex(hit);
        return index < 0 ? undefined : { path: nth(matches, index)!.path, spot: spots[index]! };
    };
    const [target] = stack;
    const textAt = (from: Element) => {
        for (const node of from.childNodes)
            if (node instanceof Text && covers(node, x, y)) {
                const found = byText(textOf(node), spot => spot === node);
                if (found) return found;
            }
        for (let element: Element | null = from; element && element !== root; element = element.parentElement) {
            const text = textOf(element);
            // 逐字动画那一层的字和读屏用的那份加起来是两倍长
            if (text.length > longest * 2) break;
            const found = text && byText(text, spot => spot.contains(from) || element!.contains(spot));
            if (found) return found;
        }
    };
    const text = textUnder(root, target, x, y);
    const written = text && textAt(text);
    if (written) return written;
    const inside = target?.closest("button, a, figure");
    const pictures = [
        ...stack,
        ...(inside && root.contains(inside) ? inside.querySelectorAll("img, video") : [])
    ].filter(element => mediaOf(element));
    for (const spot of pictures) {
        const matches = leaves.filter(({ media }) => media && mediaOf(spot).includes(media));
        if (!matches.length) continue;
        return { path: nth(matches, mediaSpots(root, matches[0]!.media!).indexOf(spot))!.path, spot };
    }
    return target && textAt(target);
}

/** 某个字段现在显示在哪里；给的是列表里的一项，就找这一项里第一个看得到的字段。都没显示出来返回 undefined */
export function spotAt(root: Element, row: BlockRow, path: Path): Spot | undefined {
    const leaves = leavesOf(row);
    for (const leaf of leaves.filter(item => samePath(item.path.slice(0, path.length), path))) {
        const order = (same: (other: Leaf) => boolean) => leaves.filter(same).indexOf(leaf);
        const found = leaf.media
            ? nth(
                  mediaSpots(root, leaf.media),
                  order(({ media }) => media === leaf.media)
              )
            : leaf.texts
                  .map(text =>
                      nth(
                          spotsOf(root, text),
                          order(({ texts }) => texts.includes(text))
                      )
                  )
                  .find(Boolean);
        if (found) return found;
    }
}

export function rectOf(spot: Spot): DOMRect {
    if (spot instanceof Element) return spot.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(spot);
    return range.getBoundingClientRect();
}

const covers = (spot: Spot, x: number, y: number) => {
    const { left, right, top, bottom } = rectOf(spot);
    return x >= left && x <= right && y >= top && y <= bottom;
};
