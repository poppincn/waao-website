import type zhHans from "./zh-Hans.ts";

// 把原文里的字面量放宽成 string，译文只需结构一致
type Widen<T> = T extends string
    ? string
    : T extends readonly (infer Item)[]
      ? readonly Widen<Item>[]
      : { readonly [Key in keyof T]: Widen<T[Key]> };

export type Messages = Widen<typeof zhHans>;
