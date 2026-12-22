import { memo, useMemo, type ComponentType } from "react";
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

const unfinished = "这个区块还缺内容，填好后就会显示。访客现在看不到它。";

// 开头是浅色的区块。页面在服务器上就按它定底色，打开时不会先闪一下深色
const light: ReadonlySet<BlockName> = new Set(["profile", "faq"]);

// 编辑页面时每改一个字整页都会收到新内容，没变的区块不重新渲染
const Block = memo(
    function Block({ block, first }: { block: PageBlock; first: boolean }) {
        const Section = sections[block.type];
        const value = useMemo(() => ({ ...block, first }), [block, first]);
        return (
            <BlockContext.Provider value={value}>
                <Section />
            </BlockContext.Provider>
        );
    },
    (a, b) => a.first === b.first && a.block.data === b.block.data && a.block.number === b.block.number
);

interface AppProps {
    locale: Locale;
    site: Site;
    blocks: PageBlock[];
    // 在后台里编辑页面，见 src/cms/edit
    editing?: boolean;
}

/** 由区块组成的页面：后台里有哪些区块、什么顺序，这里就照着渲染 */
export default function App({ locale, site, blocks, editing = false }: AppProps) {
    return (
        <Shell
            locale={locale}
            site={site}
            tone={blocks[0] && light.has(blocks[0].type) ? "light" : "dark"}
            editing={editing}
        >
            {blocks.map((block, index) => {
                // 各区块单独兜底：一块渲染出错只让这一块消失，不会把整页卸掉、只剩黑色底色（曾发生在 3D 海报环）
                const content = (
                    <ErrorBoundary
                        key={block.key}
                        fallback={editing ? <p className="unfinished">{unfinished}</p> : null}
                        retryOn={block.data}
                    >
                        <Block block={block} first={index === 0} />
                    </ErrorBoundary>
                );
                return editing ? (
                    <div key={block.key} data-block={block.key} style={{ display: "contents" }}>
                        {content}
                    </div>
                ) : (
                    content
                );
            })}
        </Shell>
    );
}
