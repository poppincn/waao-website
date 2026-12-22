import type { ArticleCard as Card, Category } from "../cms/content";
import Shell from "../components/Shell";
import { RevealText } from "../components/Text";
import { messages } from "../i18n";
import type { Locale } from "../i18n/locales";
import type { Site } from "../lib/site-context";
import ArticleCard from "./ArticleCard";
import styles from "./Articles.module.css";

interface Props {
    locale: Locale;
    site: Site;
    // 全部文章的地址
    path: string;
    articles: Card[];
    categories: Category[];
    current?: Category;
    page: number;
    hasMore: boolean;
}

/** 文章列表页：分类筛选、第一篇放大、其余三列 */
export default function ArticleList({ locale, site, path, articles, categories, current, page, hasMore }: Props) {
    const t = messages[locale].articles;
    const base = current?.href ?? path;
    // 第一页就是列表本身的地址，不带页码
    const pageHref = (target: number) => (target === 1 ? base : `${base}?page=${target}`);

    return (
        <Shell locale={locale} site={site} tone="light">
            <section className={styles.list}>
                <header className={styles.head}>
                    <p className="kicker">
                        WAAO Culture
                        {current && <span>/ {t.title}</span>}
                    </p>
                    <RevealText as="h1" className={`display ${styles.heading}`} text={current?.label ?? t.title} />
                    {categories.length > 0 && (
                        <nav className={styles.filters} aria-label={t.title}>
                            <a href={path} aria-current={current ? undefined : "page"}>
                                {t.all}
                            </a>
                            {categories.map(category => (
                                <a
                                    key={category.slug}
                                    href={category.href}
                                    aria-current={category.slug === current?.slug ? "page" : undefined}
                                >
                                    {category.label}
                                </a>
                            ))}
                        </nav>
                    )}
                </header>
                {articles.length ? (
                    <ul className={styles.grid}>
                        {articles.map((article, index) => (
                            <ArticleCard
                                key={article.href}
                                article={article}
                                index={index}
                                featured={index === 0 && page === 1}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className={styles.empty}>{t.empty}</p>
                )}
                {(page > 1 || hasMore) && (
                    <nav className={styles.pages} aria-label={t.title}>
                        {page > 1 && (
                            <a href={pageHref(page - 1)} rel="prev">
                                ← {t.previousPage}
                            </a>
                        )}
                        {hasMore && (
                            <a href={pageHref(page + 1)} rel="next">
                                {t.nextPage} →
                            </a>
                        )}
                    </nav>
                )}
            </section>
        </Shell>
    );
}
