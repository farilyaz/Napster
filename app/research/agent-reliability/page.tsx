import ContentPageView from "@/components/contentPage";
import { contentPages } from "@/lib/content-pages";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

const page = contentPages["agent-reliability"];

export const metadata: Metadata = pageMetadata({
    title: page.title,
    description: page.summary,
    path: page.href,
    image: page.image,
});

export default function AgentReliabilityResearchPage() {
    return <ContentPageView page={page} />;
}
