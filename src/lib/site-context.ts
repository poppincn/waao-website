import { createContext, useContext } from "react";

export interface NavItem {
    label: string;
    href: string;
}

// 每一页都要用到的整站信息，由服务端从后台取出
export interface Site {
    nav: NavItem[];
    // 「合作洽谈」的去处：当前页有这个区块就跳到它，没有就去首页的
    contact: string;
    // 当前页面在各语言里的地址；没有对应译文的语言指向它的首页
    paths: Record<string, string>;
    // 企业微信客服链接与按它生成的二维码（SVG），取自首页的「合作洽谈」区块
    wecom: string;
    wecomQr: string;
}

export const SiteContext = createContext<Site>({ nav: [], contact: "", paths: {}, wecom: "", wecomQr: "" });

export function useSite(): Site {
    return useContext(SiteContext);
}
