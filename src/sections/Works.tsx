import { motion, useScroll, useTransform } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { useBlock, useBlockNumber, useHeading } from "../cms/block-context";
import type { BlockData } from "../cms/blocks";
import type { Picture } from "../cms/fields";
import { RevealText } from "../components/Text";
import { useViewer } from "../components/viewer-context";
import { format, useI18n } from "../i18n";
import { cover, photo } from "../lib/picture";
import { Kicker, Section } from "../lib/tone";
import styles from "./Works.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

type Feature = BlockData<"works">["features"][number];

function Stats({ stats }: { stats: Feature["stats"] }) {
    if (!stats.length) return null;
    return (
        <dl className={styles.stats}>
            {stats.map(({ label, value }) => (
                <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
    );
}

function FeatureText({ feature }: { feature: Feature }) {
    const { t } = useI18n();
    return (
        <div className={styles.featureText}>
            <RevealText as="h2" className={`display ${styles.featureTitle}`} text={feature.title} />
            {feature.line && <p className={styles.line}>{feature.line}</p>}
            <Stats stats={feature.stats} />
            {feature.href && (
                <span className={`pill ${styles.view}`}>
                    {t.works.view}
                    <span aria-hidden="true">→</span>
                </span>
            )}
        </div>
    );
}

// 横图铺满整行，随滚动做视差；竖版海报放在左边，文字与数据在右边
function FeatureItem({ feature }: { feature: Feature }) {
    const { image, href } = feature;
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
    const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
    const wide = image.width > image.height;
    const inner = (
        <>
            <div className={styles.picture}>
                <motion.img
                    {...(wide ? cover(image, "100vw", "100vh") : photo(image, "(width < 820px) 72vw, 460px"))}
                    alt={image.alt || feature.title}
                    style={wide ? { y } : undefined}
                    loading="lazy"
                    decoding="async"
                />
            </div>
            <FeatureText feature={feature} />
        </>
    );
    return (
        <article ref={ref} className={wide ? styles.wide : styles.tall}>
            {href ? <a href={href}>{inner}</a> : <div>{inner}</div>}
        </article>
    );
}

// 海报比例不一，按比例分配同一行的宽度，行高自然对齐，也不裁切
const ratio = ({ width, height }: Picture) => ({ "--ratio": width / height }) as CSSProperties;
// 行高见 Works.module.css 的 --row
const posterSizes = ({ width, height }: Picture) => {
    const across = (row: number) => `${((row * width) / height).toFixed(1)}vw`;
    return `(width < 820px) ${across(65)}, ${across(34)}`;
};

export default function Works() {
    const { t } = useI18n();
    const block = useBlock("works");
    const number = useBlockNumber();
    const heading = useHeading();
    const open = useViewer();
    const gallery = block.posters.map(({ title, image }) => ({
        kind: "image" as const,
        picture: image,
        alt: format(t.global.poster, { title }),
        caption: title
    }));

    return (
        <Section tone="dark" className={styles.works} labelledBy="works-title">
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText as={heading} id="works-title" className={`display ${styles.title}`} text={block.title} />
                {block.lead && <p className="lead">{block.lead}</p>}
            </header>

            {block.features.map((feature, index) => (
                <FeatureItem key={index} feature={feature} />
            ))}

            {block.posters.length > 0 && (
                <div className={styles.wallBox}>
                    <h2 className={styles.wallTitle}>
                        {block.wallTitle}
                        <span>{block.posters.length}</span>
                    </h2>
                    <ul className={styles.wall}>
                        {block.posters.map(({ title, image, href }, index) => {
                            const picture = (
                                <img
                                    {...photo(image, posterSizes(image))}
                                    alt={format(t.global.poster, { title })}
                                    loading="lazy"
                                    decoding="async"
                                />
                            );
                            return (
                                <motion.li
                                    key={index}
                                    style={ratio(image)}
                                    data-reveal
                                    initial={{ opacity: 0, y: 40 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, margin: "0px 0px -6% 0px" }}
                                    transition={{ delay: (index % 4) * 0.07, duration: 0.9, ease }}
                                >
                                    {href ? (
                                        <a className={styles.poster} href={href}>
                                            {picture}
                                        </a>
                                    ) : (
                                        <button
                                            type="button"
                                            className={styles.poster}
                                            data-cursor="play"
                                            aria-label={format(t.a11y.viewPoster, { title })}
                                            onClick={() => open(gallery, index)}
                                        >
                                            {picture}
                                        </button>
                                    )}
                                    <h3 className={styles.posterTitle}>{title}</h3>
                                </motion.li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </Section>
    );
}
