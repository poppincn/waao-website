import { ReactLenis } from "lenis/react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import Cursor from "./components/Cursor";
import ErrorBoundary from "./components/ErrorBoundary";
import Topbar from "./components/Topbar";
import TouchGlow from "./components/TouchGlow";
import { ViewerProvider } from "./components/Viewer";
import { I18nContext, messages } from "./i18n";
import type { Locale } from "./i18n/locales";
import { useFinePointer, useHydrated } from "./lib/hooks";
import { useMediaGuard } from "./lib/protect";
import { ToneContext, type Tone } from "./lib/tone-context";
import Contact from "./sections/Contact";
import Culture from "./sections/Culture";
import Education from "./sections/Education";
import Footer from "./sections/Footer";
import Global from "./sections/Global";
import Hero from "./sections/Hero";
import Impact from "./sections/Impact";
import Journey from "./sections/Journey";
import Mcn from "./sections/Mcn";
import Platform from "./sections/Platform";
import World from "./sections/World";

// 各区块单独兜底：一块渲染出错只让这一块消失，不会把整页卸掉、只剩黑色底色（曾发生在 3D 海报环）
const sections = [
    { key: "hero", Component: Hero },
    { key: "platform", Component: Platform },
    { key: "impact", Component: Impact },
    { key: "journey", Component: Journey },
    { key: "world", Component: World },
    { key: "global", Component: Global },
    { key: "mcn", Component: Mcn },
    { key: "culture", Component: Culture },
    { key: "education", Component: Education },
    { key: "contact", Component: Contact }
];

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

export default function App({ locale }: { locale: Locale }) {
    const [tone, setTone] = useState<Tone>("dark");
    const i18n = useMemo(() => ({ locale, t: messages[locale] }), [locale]);
    const { t } = i18n;
    useMediaGuard();

    return (
        <I18nContext.Provider value={i18n}>
            <MotionConfig reducedMotion="user">
                <ToneContext.Provider value={setTone}>
                    <SmoothScroll />
                    <ViewerProvider>
                        <div className="site" data-tone={tone}>
                            <a className="skip" href="#main">
                                {t.a11y.skip}
                            </a>
                            <Topbar tone={tone} />
                            <main id="main">
                                {sections.map(({ key, Component }) => (
                                    <ErrorBoundary key={key} fallback={null}>
                                        <Component />
                                    </ErrorBoundary>
                                ))}
                            </main>
                            <Footer />
                            <Touch />
                        </div>
                        <Cursor />
                    </ViewerProvider>
                </ToneContext.Provider>
            </MotionConfig>
        </I18nContext.Provider>
    );
}
