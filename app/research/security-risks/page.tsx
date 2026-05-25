import ContentPageView from "@/components/contentPage";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

const page = contentPages["security-risks"];

export const metadata: Metadata = pageMetadata({
    title: page.title,
    description: page.summary,
    path: page.href,
    image: page.image,
});

export default function SecurityRisksResearchPage() {
    return <ContentPageView page={page} />;
}
