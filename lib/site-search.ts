import { contentPages } from "@/lib/content-pages";
import { docsNavigation, docsPages } from "@/lib/docs-pages";

export type SiteSearchItem = {
    title: string;
    type: "Article" | "Research" | "Blog";
    href: string;
    description: string;
    keywords: string[];
};

const docsSearchItems: SiteSearchItem[] = docsNavigation.flatMap((group) =>
    group.items.map((item) => {
        const page = docsPages[item.id];
        const sectionKeywords = page.sections.flatMap((section) => [
            section.title,
            ...section.body,
        ]);

        return {
            title: page.title,
            type: "Article",
            href: `/docs/${page.id}`,
            description: page.summary,
            keywords: [group.title, item.label, page.title, page.summary, ...sectionKeywords],
        };
    })
);

const writingSearchItems: SiteSearchItem[] = Object.values(contentPages).map((page) => ({
    title: page.title,
    type: page.type,
    href: page.href,
    description: page.summary,
    keywords: [
        page.type,
        page.eyebrow,
        page.title,
        page.summary,
        ...page.sections.flatMap((section) => [section.heading, ...section.body]),
    ],
}));

export const siteSearchItems: SiteSearchItem[] = [
    ...docsSearchItems,
    ...writingSearchItems,
];
