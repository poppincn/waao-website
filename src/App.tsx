import type { ComponentType } from "react";
import { BlockContext } from "./cms/block-context";
import type { BlockName, PageBlock } from "./cms/blocks";
import ErrorBoundary from "./components/ErrorBoundary";
import Shell from "./components/Shell";
import type { Locale } from "./i18n/locales";
import type { Site } from "./lib/site-context";
import Contact from "./sections/Contact";
import Culture from "./sections/Culture";
import Education from "./sections/Education";
import Faq from "./sections/Faq";
import Global from "./sections/Global";
import Hero from "./sections/Hero";
import Impact from "./sections/Impact";
import Journey from "./sections/Journey";
import Mcn from "./sections/Mcn";
import Platform from "./sections/Platform";
import Profile from "./sections/Profile";
import Work from "./sections/Work";
import Works from "./sections/Works";
import World from "./sections/World";

const sections: Record<BlockName, ComponentType> = {
    hero: Hero,
    platform: Platform,
    impact: Impact,
    journey: Journey,
    world: World,
    global: Global,
    mcn: Mcn,
    culture: Culture,
    education: Education,
    works: Works,
    work: Work,
    profile: Profile,
    faq: Faq,
    contact: Contact
};

// 开头是浅色的区块。页面在服务器上就按它定底色，打开时不会先闪一下深色
const light: ReadonlySet<BlockName> = new Set(["profile", "faq"]);

/** 由区块组成的页面：后台里有哪些区块、什么顺序，这里就照着渲染 */
export default function App({ locale, site, blocks }: { locale: Locale; site: Site; blocks: PageBlock[] }) {
    return (
        <Shell locale={locale} site={site} tone={blocks[0] && light.has(blocks[0].type) ? "light" : "dark"}>
            {blocks.map((block, index) => {
                const Section = sections[block.type];
                // 各区块单独兜底：一块渲染出错只让这一块消失，不会把整页卸掉、只剩黑色底色（曾发生在 3D 海报环）
                return (
                    <ErrorBoundary key={block.key} fallback={null}>
                        <BlockContext.Provider value={{ ...block, first: index === 0 }}>
                            <Section />
                        </BlockContext.Provider>
                    </ErrorBoundary>
                );
            })}
        </Shell>
    );
}
