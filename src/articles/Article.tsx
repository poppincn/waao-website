import type { ReactNode } from "react";
import type { ArticleCard as Card } from "../cms/content";
import Shell from "../components/Shell";
import { RevealText } from "../components/Text";
import { messages } from "../i18n";
import type { Locale } from "../i18n/locales";
import type { Site } from "../lib/site-context";
import ArticleCard, { ArticleMeta } from "./ArticleCard";
import styles from "./Articles.module.css";

interface Props {
    locale: Locale;
    site: Site;
    // 全部文章的地址
    path: string;
    article: Card;
    tags: string[];
    latest: Card[];
    // 正文由服务端渲染好传进来，浏览器里不带富文本的渲染代码
    children?: ReactNode;
}

export default function Article({ locale, site, path, article, tags, latest, children }: Props) {
    const t = messages[locale].articles;
    const { cover } = article;
    return (
        <Shell locale={locale} site={site} tone="light">
            <article className={styles.article}>
                <header className={styles.articleHead}>
                    <ArticleMeta article={article} link />
                    <RevealText as="h1" className={`display ${styles.articleTitle}`} text={article.title} />
                    {article.excerpt && <p className={`lead ${styles.lead}`}>{article.excerpt}</p>}
                </header>
                {cover && (
                    <img
                        className={styles.articleCover}
                        src={cover.src}
                        width={cover.width}
                        height={cover.height}
                        alt={cover.alt}
                        fetchPriority="high"
                    />
                )}
                <div className={styles.body}>{children}</div>
                {tags.length > 0 && (
                    <ul className={styles.tags}>
                        {tags.map(tag => (
                            <li key={tag}>{tag}</li>
                        ))}
                    </ul>
                )}
            </article>
            <aside className={styles.latest}>
                <div className={styles.latestHead}>
                    {latest.length > 0 && <h2>{t.latest}</h2>}
                    <a href={path}>{t.back} →</a>
                </div>
                {latest.length > 0 && (
                    <ul className={styles.grid}>
                        {latest.map((item, index) => (
                            <ArticleCard key={item.href} article={item} index={index} as="h3" />
                        ))}
                    </ul>
                )}
            </aside>
        </Shell>
    );
}
