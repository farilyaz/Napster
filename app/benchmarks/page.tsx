import ContentPageView from "@/components/contentPage";
import { contentPages } from "@/lib/content-pages";

export default function BenchmarksPage() {
    return <ContentPageView page={contentPages.benchmarks} />;
}
