// subset-font 没有自带类型声明，这里只写本项目用到的部分
declare module "subset-font" {
    interface Options {
        targetFormat?: "sfnt" | "woff" | "woff2" | "truetype";
        variationAxes?: Record<string, number | { min: number; max: number; default?: number }>;
    }
    export default function subsetFont(font: Buffer, text: string, options?: Options): Promise<Buffer>;
}
