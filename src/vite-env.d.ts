/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** 媒体根地址：开发时是本地 /media，构建时指向 TOS 桶 */
    readonly VITE_MEDIA_BASE?: string;
    /** 站点地址，用于 canonical、hreflang 与站点地图，例如 https://www.waao.com.cn */
    readonly VITE_SITE_URL?: string;
}

declare module "virtual:wecom-qr" {
    const svg: string;
    export default svg;
}

// EmDash 的登录中间件放进来的，它的类型声明里没有：带代理令牌的请求才有
declare namespace App {
    interface Locals {
        tokenScopes?: string[];
        tokenId?: string;
    }
    interface SessionData {
        // 用出圈账号登录时记下：哪个账号、那边的哪次登录、什么时候
        poppin?: { accountId: string; sessionId: string | null; at: number };
    }
}
