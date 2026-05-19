import DocsShell from "@/components/docsShell";
import { docsPages, docsSlugs } from "@/lib/docs-pages";
import { notFound } from "next/navigation";

export function generateStaticParams() {
    return docsSlugs.map((slug) => ({ slug }));
}

export default async function DocsTopicPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const page = docsPages[slug];

    if (!page) {
        notFound();
    }

    return <DocsShell page={page} />;
}
