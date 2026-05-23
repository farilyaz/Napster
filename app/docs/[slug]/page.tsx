import DocsShell from "@/components/docsShell";
import { docsPages, docsSlugs } from "@/lib/docs-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export function generateStaticParams() {
    return docsSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const page = docsPages[slug];

    if (!page) {
        return pageMetadata({
            title: "Docs page not found",
            description: "This Nap Code documentation page could not be found.",
            path: `/docs/${slug}`,
            noIndex: true,
        });
    }

    return pageMetadata({
        title: page.title,
        description: page.summary,
        path: `/docs/${page.id}`,
    });
}

export default async function DocsTopicPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const page = docsPages[slug];

    if (!page) {
        notFound();
    }

    return <DocsShell page={page} />;
}
