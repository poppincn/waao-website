import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, type PointerEvent } from "react";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { world } from "../content/media";
import { useI18n } from "../i18n";
import { useFinePointer } from "../lib/hooks";
import { tiltX, tiltY } from "../lib/sense";
import { media } from "../lib/media";
import { Kicker, Section } from "../lib/tone";
import { Variant } from "../lib/variant";
import styles from "./World.module.css";
import WorldPanorama from "./WorldPanorama";

const ease = [0.16, 1, 0.3, 1] as const;

// 穿书通道：圆形遮罩随滚动张开，像从书页的裂口走进 Rosa & Tigris 的世界
function Portal() {
    const { t } = useI18n();
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
    const radius = useTransform(scrollYProgress, [0, 0.75], [9, 78]);
    const clipPath = useTransform(radius, value => `circle(${value}% at 50% 50%)`);
    const imageScale = useTransform(scrollYProgress, [0, 1], [1.35, 1]);
    const nameScale = useTransform(scrollYProgress, [0, 0.75], [1, 2.4]);
    const nameOpacity = useTransform(scrollYProgress, [0.35, 0.7], [1, 0]);
    const captionOpacity = useTransform(scrollYProgress, [0.7, 0.9], [0, 1]);

    return (
        <div ref={ref} className={styles.portalTrack}>
            <div className={styles.portalStage}>
                <motion.div className={styles.portal} style={{ clipPath }}>
                    <motion.img
                        src={media(world.portal.src)}
                        width={world.portal.width}
                        height={world.portal.height}
                        alt={t.world.portal}
                        style={{ scale: imageScale }}
                        loading="lazy"
                        decoding="async"
                    />
                </motion.div>
                <motion.p
                    className={styles.project}
                    style={{ scale: nameScale, opacity: nameOpacity }}
                    aria-hidden="true"
                >
                    {t.world.project}
                </motion.p>
                <motion.p className={styles.portalCaption} style={{ opacity: captionOpacity }} aria-hidden="true">
                    {t.world.portal}
                </motion.p>
            </div>
        </div>
    );
}

function Character({ index }: { index: number }) {
    const { t } = useI18n();
    const open = useViewer();
    const fine = useFinePointer();
    const character = t.world.characters[index];
    const picture = world.characters[index];
    const pointerX = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
    const pointerY = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
    // 触屏上没有悬停，改由手机倾斜带动人物图
    const gyroX = useSpring(tiltY, { stiffness: 120, damping: 18 });
    const gyroY = useSpring(tiltX, { stiffness: 120, damping: 18 });
    const rotateX = useTransform(() => (fine ? pointerX.get() : gyroX.get() * -6));
    const rotateY = useTransform(() => (fine ? pointerY.get() : gyroY.get() * 8));

    const tilt = (event: PointerEvent<HTMLElement>) => {
        if (!fine) return;
        const box = event.currentTarget.getBoundingClientRect();
        pointerY.set(((event.clientX - box.left) / box.width - 0.5) * 8);
        pointerX.set(-((event.clientY - box.top) / box.height - 0.5) * 6);
    };
    const reset = () => {
        pointerX.set(0);
        pointerY.set(0);
    };

    return (
        <motion.article
            className={styles.character}
            data-reveal
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ delay: index * 0.12, duration: 1, ease }}
        >
            <motion.button
                type="button"
                className={styles.characterImage}
                style={{ rotateX, rotateY }}
                onPointerMove={tilt}
                onPointerLeave={reset}
                data-cursor="play"
                onClick={() => open([{ kind: "image", picture, alt: character.image, caption: character.name }])}
            >
                <img
                    src={media(picture.src)}
                    width={picture.width}
                    height={picture.height}
                    alt={character.image}
                    loading="lazy"
                    decoding="async"
                />
            </motion.button>
            <p className={styles.characterName}>{character.name}</p>
            <h4 className={styles.characterRole}>{character.role}</h4>
            {character.paragraphs.map(paragraph => (
                <p key={paragraph} className={styles.characterText}>
                    {paragraph}
                </p>
            ))}
        </motion.article>
    );
}

// 电脑版的王城：宽幅图随滚动做视差
function KingdomParallax() {
    const { t } = useI18n();
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
    const y = useTransform(scrollYProgress, [0, 1], ["-9%", "9%"]);
    return (
        <figure ref={ref} className={styles.kingdom}>
            <motion.img
                src={media(world.kingdom.src)}
                width={world.kingdom.width}
                height={world.kingdom.height}
                alt={t.world.kingdom}
                style={{ y }}
                loading="lazy"
                decoding="async"
            />
        </figure>
    );
}

export default function World() {
    const { t } = useI18n();

    return (
        <Section id="world" tone="dark" className={styles.world} labelledBy="world-title">
            <Portal />

            <div className={styles.intro}>
                <Kicker index={4} code={t.world.code} label={t.world.label} />
                <RevealText id="world-title" className={`display ${styles.title}`} text={t.world.title} />
                <motion.p
                    className={styles.body}
                    data-reveal
                    initial={{ opacity: 0, y: 32 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-10% 0px" }}
                    transition={{ duration: 0.9, ease }}
                >
                    {t.world.body}
                </motion.p>
            </div>

            {/* 手机上换成可以倾斜、拖动环顾的全景 */}
            <Variant narrow={<WorldPanorama />} wide={<KingdomParallax />} />

            <div className={styles.build}>
                <p className={styles.buildCode}>{t.world.buildCode}</p>
                <RevealText as="h3" className={`display ${styles.buildTitle}`} text={t.world.buildTitle} />
                <ol className={styles.places}>
                    {t.world.places.map((place, index) => (
                        <motion.li
                            key={place.name}
                            data-reveal
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-10% 0px" }}
                            transition={{ delay: index * 0.08, duration: 0.8, ease }}
                        >
                            <span>{String(index + 1).padStart(2, "0")}</span>
                            <strong>{place.name}</strong>
                            <em>{place.meaning}</em>
                        </motion.li>
                    ))}
                </ol>
                <p className={styles.buildBody}>{t.world.buildBody}</p>
            </div>

            <div className={styles.cast}>
                <p className="kicker">
                    <b>04.1</b>
                    {t.world.charactersCode}
                    <span>/ {t.world.charactersLabel}</span>
                </p>
                <div className={styles.characters}>
                    {t.world.characters.map((character, index) => (
                        <Character key={character.name} index={index} />
                    ))}
                </div>
            </div>
        </Section>
    );
}
