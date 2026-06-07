import ContentPageView from "@/components/contentPage";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

const page = contentPages["secure-review-loops"];

export const metadata: Metadata = pageMetadata({
    title: page.title,
    description: page.summary,
    path: page.href,
    image: page.image,
});

export default function SecureReviewLoopsResearchPage() {
    return <ContentPageView page={page} />;
}
