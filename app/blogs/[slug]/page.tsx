import ContentPageView from "@/components/contentPage";
import { contentPages } from "@/lib/content-pages";
import { notFound } from "next/navigation";

export function generateStaticParams() {
    return Object.values(contentPages)
        .filter((page) => page.type !== "Research")
        .map((page) => ({ slug: page.slug }));
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const page = contentPages[slug];

    if (!page || page.type === "Research") {
        notFound();
    }

    return <ContentPageView page={page} />;
}
