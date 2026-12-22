// 结构化数据（schema.org）：由页面内容自动生成，告诉搜索引擎和 AI 这是哪家公司、这一页讲的是什么。
// 只写页面上看得到的内容；没填的不写。
import { brandName, company, studio } from "../content/brand";
import { messages } from "../i18n";
import { localeInfo, localePath, type Locale } from "../i18n/locales";
import { atWidth } from "../lib/picture";
import { siteUrl } from "../lib/site-env";
import type { BlockData, BlockName, PageBlock } from "./blocks";
import { type loadArticle, type loadPage, type Crumb } from "./content";
import { articlesPath } from "./paths";
import { answered } from "./faq";
import { blank } from "./fields";
import { outside } from "./share-image";

type Node = Record<string, unknown>;

const absolute = (path: string) => new URL(path, siteUrl).href;
const reference = { "@id": `${siteUrl}/#organization` };
const website = (locale: Locale) => ({ "@id": `${absolute(localePath(locale))}#website` });

function dataOf<N extends BlockName>(blocks: PageBlock[], type: N): BlockData<N> | undefined {
    return blocks.find(block => block.type === type)?.data as BlockData<N> | undefined;
}

function organization(blocks: PageBlock[] = []): Node {
    const profile = dataOf(blocks, "profile");
    const honours = profile?.honours.filter(({ year }) => year) ?? [];
    return {
        "@type": "Organization",
        ...reference,
        name: brandName,
        legalName: company.legalName,
        alternateName: company.aliases,
        url: `${siteUrl}/`,
        logo: absolute("/favicon.svg"),
        description: profile?.statement || undefined,
        email: dataOf(blocks, "contact")?.email || undefined,
        award: honours.length ? honours.map(({ year, title }) => `${year} ${title}`) : undefined,
        brand: { "@type": "Brand", name: studio.name, url: studio.url }
    };
}

function breadcrumbs(locale: Locale, crumbs: Crumb[]): Node {
    return {
        "@type": "BreadcrumbList",
        itemListElement: [{ title: messages[locale].meta.siteName, path: localePath(locale) }, ...crumbs].map(
            ({ title, path }, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: title,
                item: absolute(path)
            })
        )
    };
}

function questions(block: BlockData<"faq">): Node[] {
    return answered(block.items).map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer }
    }));
}

function workList({ features, posters }: BlockData<"works">): Node {
    return {
        "@type": "ItemList",
        itemListElement: [...features, ...posters].map(({ title, href }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: title,
            url: href ? absolute(href) : undefined
        }))
    };
}

function series(work: BlockData<"work">, blocks: PageBlock[], url: string): Node {
    const pictures = work.pictures.filter(({ src }) => src !== blank.src);
    const characters = dataOf(blocks, "world")?.characters ?? [];
    return {
        "@type": "TVSeries",
        name: work.title,
        description: work.synopsis.join("\n") || work.line || undefined,
        url,
        image: pictures.length ? pictures.map(picture => outside(atWidth(picture, 1600))) : undefined,
        character: characters.length ? characters.map(({ name }) => ({ "@type": "Person", name })) : undefined
    };
}

// 第一块决定这一页是什么：公司档案是「关于」，作品列表是合集，其余是普通页面
function subject(blocks: PageBlock[], url: string): Node {
    const [first] = blocks;
    if (first?.type === "profile") return { "@type": "AboutPage", mainEntity: reference };
    if (first?.type === "works") return { "@type": "CollectionPage", mainEntity: workList(first.data) };
    if (first?.type === "work") return { "@type": "WebPage", mainEntity: series(first.data, blocks, url) };
    if (first?.type === "faq") return { "@type": "FAQPage", mainEntity: questions(first.data) };
    return { "@type": "WebPage" };
}

type Page = Pick<
    NonNullable<Awaited<ReturnType<typeof loadPage>>>,
    "title" | "head" | "blocks" | "parents" | "updatedAt"
>;

export function structuredPage(locale: Locale, path: string, page: Page): object {
    const url = absolute(path);
    const { siteName } = messages[locale].meta;
    const inLanguage = localeInfo[locale].htmlLang;
    const home = path === localePath(locale);
    // 问答不在第一块时单独列出来
    const faq = page.blocks.find((block, index) => index > 0 && block.type === "faq")?.data as
        BlockData<"faq"> | undefined;
    return {
        "@context": "https://schema.org",
        "@graph": [
            organization(page.blocks),
            { "@type": "WebSite", ...website(locale), name: siteName, url: absolute(localePath(locale)), inLanguage },
            {
                ...subject(page.blocks, url),
                "@id": url,
                url,
                name: page.title,
                description: page.head.description || undefined,
                inLanguage,
                dateModified: page.updatedAt?.toISOString(),
                isPartOf: website(locale),
                publisher: reference
            },
            ...(faq ? [{ "@type": "FAQPage", "@id": `${url}#faq`, inLanguage, mainEntity: questions(faq) }] : []),
            ...(home ? [] : [breadcrumbs(locale, [...page.parents, { title: page.title, path }])])
        ]
    };
}

type Article = NonNullable<Awaited<ReturnType<typeof loadArticle>>>;

export function structuredArticle(
    locale: Locale,
    path: string,
    { head, article, tags, updatedAt }: Pick<Article, "head" | "article" | "tags" | "updatedAt">
): object {
    return {
        "@context": "https://schema.org",
        "@graph": [
            organization(),
            {
                "@type": "NewsArticle",
                headline: article.title,
                description: head.description,
                inLanguage: localeInfo[locale].htmlLang,
                mainEntityOfPage: absolute(path),
                datePublished: article.date?.iso,
                dateModified: updatedAt?.toISOString(),
                image: article.cover ? outside(atWidth(article.cover, 1600)) : undefined,
                articleSection: article.category?.label,
                keywords: tags.length ? tags : undefined,
                author: reference,
                publisher: reference
            },
            breadcrumbs(locale, [
                { title: messages[locale].articles.title, path: articlesPath(locale) },
                { title: article.title, path }
            ])
        ]
    };
}
