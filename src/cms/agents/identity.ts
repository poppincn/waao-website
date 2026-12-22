// 当前请求是谁发的。插件拿不到登录信息与代理令牌，所以由中间件放在这里，审核插件从这里读
import { AsyncLocalStorage } from "node:async_hooks";
import type { Level } from "./policy";

export interface Identity {
    emdash: App.Locals["emdash"];
    user?: { id: string; name: string | null; role: number };
    // 这位同事的改动要由别人通过后才上线（src/cms/review/members.ts）
    reviewed?: boolean;
    // 只有带代理令牌的请求才有
    agent?: { id: string; level: Level };
}

export const identity = new AsyncLocalStorage<Identity>();
