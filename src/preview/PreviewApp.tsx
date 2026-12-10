import { ReactLenis } from "lenis/react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import Topbar from "../components/Topbar";
import { ViewerProvider } from "../components/Viewer";
import { I18nContext, messages } from "../i18n";
import { useMediaGuard } from "../lib/protect";
import { ToneContext, type Tone } from "../lib/tone-context";
import Contact from "../sections/Contact";
import CardDeck from "./CardDeck";
import ClipHero from "./ClipHero";
import RingSection from "./RingSection";
import TiltPanorama from "./TiltPanorama";
import TouchGlow from "./TouchGlow";

function SmoothScroll() {
    const reduce = useReducedMotion();
    if (reduce) return null;
    return <ReactLenis root options={{ lerp: 0.1, anchors: { offset: -72 } }} />;
}

// 原型页：开场片花、业务路径翻牌、世界观倾斜全景、海外案例海报环，最后接现有的合作洽谈
export default function PreviewApp() {
    const [tone, setTone] = useState<Tone>("dark");
    const i18n = useMemo(() => ({ locale: "zh-Hans" as const, t: messages["zh-Hans"] }), []);
    useMediaGuard();

    return (
        <I18nContext.Provider value={i18n}>
            <MotionConfig reducedMotion="user">
                <ToneContext.Provider value={setTone}>
                    <SmoothScroll />
                    <ViewerProvider>
                        <div className="site" data-tone={tone}>
                            <Topbar tone={tone} consult />
                            <main id="main">
                                <ClipHero />
                                <CardDeck />
                                <TiltPanorama />
                                <RingSection />
                                <Contact />
                            </main>
                            <TouchGlow />
                        </div>
                    </ViewerProvider>
                </ToneContext.Provider>
            </MotionConfig>
        </I18nContext.Provider>
    );
}
