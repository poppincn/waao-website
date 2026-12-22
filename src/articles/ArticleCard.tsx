import { motion } from "motion/react";
import type { ArticleCard as Card } from "../cms/content";
import styles from "./Articles.module.css";

const ease = [0.16, 1, 0.3, 1] as const;

export function ArticleMeta({ article, link = false }: { article: Card; link?: boolean }) {
    const { category, date } = article;
    return (
        <p className={styles.meta}>
            {category && (link ? <a href={category.href}>{category.label}</a> : <b>{category.label}</b>)}
            {date && <time dateTime={date.iso}>{date.text}</time>}
        </p>
    );
}

// 没有封面的文章用一块纯色底代替，上面写发布的月和日，版面不留空洞
function Cover({ article, eager }: { article: Card; eager: boolean }) {
    const { cover, date } = article;
    return (
        <div className={styles.cover}>
            {cover ? (
                <img
                    src={cover.src}
                    width={cover.width}
                    height={cover.height}
                    alt=""
                    loading={eager ? "eager" : "lazy"}
                    decoding="async"
                />
            ) : (
                <span aria-hidden="true">{date?.iso.slice(5, 10).replace("-", ".")}</span>
            )}
        </div>
    );
}

interface Props {
    article: Card;
    index?: number;
    // 列表第一篇放大，左图右文
    featured?: boolean;
    as?: "h2" | "h3";
}

export default function ArticleCard({ article, index = 0, featured = false, as: Title = "h2" }: Props) {
    return (
        <motion.li
            className={featured ? styles.featured : undefined}
            data-reveal
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -8% 0px" }}
            transition={{ delay: (index % 3) * 0.08, duration: 0.9, ease }}
        >
            <a className={styles.card} href={article.href}>
                <Cover article={article} eager={featured} />
                <div className={styles.text}>
                    <ArticleMeta article={article} />
                    <Title className={styles.title}>{article.title}</Title>
                    {article.excerpt && <p className={styles.excerpt}>{article.excerpt}</p>}
                </div>
            </a>
        </motion.li>
    );
}
