import { ReactLenis } from "lenis/react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useMemo, useState, type ReactNode } from "react";
import { I18nContext, messages } from "../i18n";
import type { Locale } from "../i18n/locales";
import { useFinePointer, useHydrated } from "../lib/hooks";
import { useMediaGuard } from "../lib/protect";
import { SiteContext, type Site } from "../lib/site-context";
import { ToneContext, type Tone } from "../lib/tone-context";
import Footer from "../sections/Footer";
import Cursor from "./Cursor";
import Topbar from "./Topbar";
import TouchGlow from "./TouchGlow";
import { ViewerProvider } from "./Viewer";

function SmoothScroll() {
    const reduce = useReducedMotion();
    const hydrated = useHydrated();
    if (!hydrated || reduce) return null;
    // anchors：站内锚点也走平滑滚动，并给固定顶栏留出位置
    return <ReactLenis root options={{ lerp: 0.1, anchors: { offset: -72 } }} />;
}

// 触屏上手指按住时的光晕与涟漪；有鼠标的电脑上用自定义光标，不显示它
function Touch() {
    const hydrated = useHydrated();
    const fine = useFinePointer();
    return hydrated && !fine ? <TouchGlow /> : null;
}

export interface ShellProps {
    locale: Locale;
    site: Site;
    // 打开时的明暗基调；页面里的区块滚到中间时会再改
    tone?: Tone;
    // 在后台里编辑页面：用系统自己的光标，点哪里才看得清
    editing?: boolean;
    children?: ReactNode;
}

/** 整站外壳：顶栏、页脚、平滑滚动、光标与看图。页面和文章都放在它里面 */
export default function Shell({ locale, site, tone: initialTone = "dark", editing = false, children }: ShellProps) {
    const [tone, setTone] = useState<Tone>(initialTone);
    const i18n = useMemo(() => ({ locale, t: messages[locale] }), [locale]);
    useMediaGuard();

    return (
        <I18nContext.Provider value={i18n}>
            <SiteContext.Provider value={site}>
                <MotionConfig reducedMotion="user">
                    <ToneContext.Provider value={setTone}>
                        <SmoothScroll />
                        <ViewerProvider>
                            <div className="site" data-tone={tone}>
                                <a className="skip" href="#main">
                                    {i18n.t.a11y.skip}
                                </a>
                                <Topbar tone={tone} />
                                <main id="main">{children}</main>
                                <Footer />
                                {!editing && <Touch />}
                            </div>
                            {!editing && <Cursor />}
                        </ViewerProvider>
                    </ToneContext.Provider>
                </MotionConfig>
            </SiteContext.Provider>
        </I18nContext.Provider>
    );
}
