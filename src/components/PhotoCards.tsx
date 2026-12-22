import { motion } from "motion/react";
import type { Picture } from "../cms/fields";
import { format, useI18n } from "../i18n";
import { covering, photo } from "../lib/picture";
import styles from "./PhotoCards.module.css";
import { useViewer } from "./viewer-context";

const ease = [0.16, 1, 0.3, 1] as const;

export interface PhotoCard {
    title: string;
    // 标题下的一行补充（如赛事全称），没有就留空
    note: string;
    pictures: Picture[];
}

// 照片卡片：每张卡片一组照片，平时显示第一张、悬停换到第二张，点开按组浏览全部。
// 「公司与团队」与「校企共创」共用；三组排一行，四组排成两行两列
export default function PhotoCards({ cards }: { cards: PhotoCard[] }) {
    const { t } = useI18n();
    const open = useViewer();
    // 一张卡片有多宽，高是宽的四分之三
    const width = cards.length === 3 ? 30 : 45;

    return (
        <>
            <ul className={styles.cards} data-count={cards.length}>
                {cards.map(({ title, note, pictures }, index) => {
                    const gallery = pictures.map((picture, pictureIndex) => ({
                        kind: "image" as const,
                        picture,
                        alt: picture.alt || format(t.culture.photo, { title, index: pictureIndex + 1 }),
                        caption: title
                    }));
                    return (
                        <motion.li
                            key={index}
                            data-reveal
                            initial={{ opacity: 0, y: 48 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-10% 0px" }}
                            transition={{ delay: index * 0.1, duration: 1, ease }}
                        >
                            <button
                                type="button"
                                className={styles.card}
                                data-cursor="play"
                                aria-label={format(t.a11y.viewPhoto, { title })}
                                onClick={() => open(gallery)}
                            >
                                {pictures.slice(0, 2).map((picture, pictureIndex) => (
                                    <img
                                        key={pictureIndex}
                                        {...photo(
                                            picture,
                                            `(width < 820px) 110vw, ${covering(picture, `${width}vw`, `${width * 0.75}vw`)}`
                                        )}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                        data-layer={pictureIndex}
                                    />
                                ))}
                                {pictures.length > 1 && (
                                    <span className={styles.more} aria-hidden="true">
                                        1 / {pictures.length}
                                    </span>
                                )}
                            </button>
                            <div className={styles.title}>
                                <span>{String(index + 1).padStart(2, "0")}</span>
                                <p>{title}</p>
                                {note && <p className={styles.note}>{note}</p>}
                            </div>
                        </motion.li>
                    );
                })}
            </ul>
            <p className={styles.hint} aria-hidden="true">
                ← {t.mobile.deckHint} →
            </p>
        </>
    );
}
