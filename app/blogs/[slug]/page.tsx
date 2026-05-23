import ContentPageView from "@/components/contentPage";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export function generateStaticParams() {
    return Object.values(contentPages)
        .filter((page) => page.type !== "Research")
        .map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const page = contentPages[slug];

    if (!page || page.type === "Research") {
        return pageMetadata({
            title: "Blog not found",
            description: "This Nap Code blog page could not be found.",
            path: `/blogs/${slug}`,
            noIndex: true,
        });
    }

    return pageMetadata({
        title: page.title,
        description: page.summary,
        path: page.href,
        image: page.image,
    });
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const page = contentPages[slug];

    if (!page || page.type === "Research") {
        notFound();
    }

    return <ContentPageView page={page} />;
}
