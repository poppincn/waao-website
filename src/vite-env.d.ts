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
