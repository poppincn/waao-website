// 区块字段：一处定义，同时得到后台表单、页面组件用的类型，以及存库格式与页面数据之间的转换。
// EmDash 的重复项里不能再嵌重复项，也只能放图片字段，所以几张一组的图片拆成固定几格，成对的小数据写成一行一条。

export interface Picture {
    src: string;
    width: number;
    height: number;
    alt: string;
    // 缩好的几种宽度，见 images.ts
    widths?: number[];
}

export interface Pair {
    label: string;
    value: string;
}

// 后台图片字段存的值（EmDash 的 MediaValue 里页面用得到的部分）
export interface MediaValue {
    src?: string;
    alt?: string;
    width?: number;
    height?: number;
    meta?: { storageKey?: string };
}

export interface FieldDefinition {
    slug: string;
    label: string;
    type: "string" | "text" | "url" | "number" | "image" | "repeater";
    required?: boolean;
    validation?: Record<string, unknown>;
}

type Row = Record<string, unknown>;

export interface Context {
    // 媒体文件的存储键换成浏览器能打开的地址
    mediaUrl: (storageKey: string) => string;
    // 这张图缩好了哪几种宽度
    widths?: (storageKey: string) => number[];
}

export interface Kind<T> {
    fields: (slug: string) => FieldDefinition[];
    decode: (row: Row, slug: string, context: Context) => T;
    // 写成方法而不是函数属性：各种字段才能放进同一个 Shape（方法参数是双变的）
    encode(value: T, slug: string): Row;
}

export type Shape = Record<string, Kind<unknown>>;
export type Data<S extends Shape> = { -readonly [K in keyof S]: S[K] extends Kind<infer T> ? T : never };

// 还没选图时用一张透明图占位：编辑到一半的草稿也能打开
export const blank: Picture = {
    src: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
    width: 1600,
    height: 1200,
    alt: ""
};

export const isPicture = (value: object): value is Picture => "src" in value && "alt" in value;

const snake = (key: string) => key.replace(/[A-Z]/g, char => `_${char.toLowerCase()}`);
const asText = (value: unknown) => (typeof value === "string" ? value : "");
const splitLines = (value: unknown) =>
    asText(value)
        .split("\n")
        .map(line => line.trim())
        .filter(Boolean);

function mediaSrc(value: unknown, context: Context): string {
    const item = value as MediaValue | null | undefined;
    const key = item?.meta?.storageKey;
    return key ? context.mediaUrl(key) : (item?.src ?? "");
}

export function toPicture(value: unknown, context: Context): Picture | null {
    const src = mediaSrc(value, context);
    if (!src) return null;
    const item = value as MediaValue;
    const key = item.meta?.storageKey;
    const widths = key ? context.widths?.(key) : undefined;
    return {
        src,
        width: item.width ?? blank.width,
        height: item.height ?? blank.height,
        alt: item.alt ?? "",
        ...(widths?.length ? { widths } : {})
    };
}

function plain(type: "string" | "text" | "url") {
    return (label: string): Kind<string> => ({
        fields: slug => [{ slug, label, type }],
        decode: (row, slug) => asText(row[slug]),
        encode: (value, slug) => ({ [slug]: value })
    });
}

/** 单行文字 */
export const string = plain("string");
/** 多行文字 */
export const text = plain("text");
/** 网址。EmDash 不接受空字符串的网址，没填就不写这一项 */
export const url = (label: string): Kind<string> => ({
    ...plain("url")(label),
    encode: (value, slug): Row => (value ? { [slug]: value } : {})
});

export function number(label: string, fallback: number): Kind<number> {
    return {
        fields: slug => [{ slug, label, type: "number" }],
        decode: (row, slug) => (typeof row[slug] === "number" ? row[slug] : fallback),
        encode: (value, slug) => ({ [slug]: value })
    };
}

/** 几条短文字，一行一条 */
export function lines(label: string): Kind<string[]> {
    return {
        fields: slug => [{ slug, label: `${label}（一行一条）`, type: "text" }],
        decode: (row, slug) => splitLines(row[slug]),
        encode: (value, slug) => ({ [slug]: value.join("\n") })
    };
}

/** 名称与数值，一行一条，用冒号隔开 */
export function pairs(label: string): Kind<Pair[]> {
    return {
        fields: slug => [{ slug, label: `${label}（一行一条，写成「名称：数值」）`, type: "text" }],
        decode: (row, slug) =>
            splitLines(row[slug]).map(line => {
                const at = line.search(/[：:]/);
                return at < 0
                    ? { label: line, value: "" }
                    : { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
            }),
        encode: (value, slug) => ({ [slug]: value.map(item => `${item.label}：${item.value}`).join("\n") })
    };
}

export function image(label: string): Kind<Picture> {
    return {
        fields: slug => [{ slug, label, type: "image" }],
        decode: (row, slug, context) => toPicture(row[slug], context) ?? blank,
        encode: (value, slug) => ({ [slug]: value })
    };
}

/** 一组图片，最多 count 张，页面按顺序取填了的 */
export function images(label: string, count: number): Kind<Picture[]> {
    const slots = Array.from({ length: count }, (_, index) => index + 1);
    return {
        fields: slug => slots.map(slot => ({ slug: `${slug}_${slot}`, label: `${label} ${slot}`, type: "image" })),
        decode: (row, slug, context) => {
            const filled = slots.flatMap(slot => toPicture(row[`${slug}_${slot}`], context) ?? []);
            return filled.length ? filled : [blank];
        },
        encode: (value, slug) => Object.fromEntries(value.map((picture, index) => [`${slug}_${index + 1}`, picture]))
    };
}

/** 视频文件。重复项里没有文件字段，借图片字段的选择器，只允许选 MP4 */
export function video(label: string): Kind<string> {
    return {
        fields: slug => [{ slug, label, type: "image", validation: { allowedMimeTypes: ["video/mp4"] } }],
        decode: (row, slug, context) => mediaSrc(row[slug], context),
        encode: (value, slug) => ({ [slug]: { src: value } })
    };
}

/** 可以增删排序的一组内容 */
export function list<S extends Shape>(
    label: string,
    shape: S,
    limits: { min?: number; max?: number } = {}
): Kind<Data<S>[]> {
    return {
        fields: slug => [
            {
                slug,
                label,
                type: "repeater",
                validation: {
                    subFields: fieldsOf(shape),
                    ...(limits.min === undefined ? {} : { minItems: limits.min }),
                    ...(limits.max === undefined ? {} : { maxItems: limits.max })
                }
            }
        ],
        decode: (row, slug, context) =>
            Array.isArray(row[slug]) ? (row[slug] as Row[]).map(item => decode(shape, item, context)) : [],
        encode: (value, slug) => ({ [slug]: value.map(item => encode(shape, item)) })
    };
}

export function fieldsOf(shape: Shape): FieldDefinition[] {
    return Object.entries(shape).flatMap(([key, kind]) => kind.fields(snake(key)));
}

export function decode<S extends Shape>(shape: S, row: Row, context: Context): Data<S> {
    return Object.fromEntries(
        Object.entries(shape).map(([key, kind]) => [key, kind.decode(row, snake(key), context)])
    ) as Data<S>;
}

export function encode<S extends Shape>(shape: S, data: Data<S>): Row {
    return Object.assign(
        {},
        ...Object.entries(shape).map(([key, kind]) => kind.encode((data as Row)[key], snake(key)))
    ) as Row;
}
