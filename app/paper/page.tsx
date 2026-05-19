import ContentPageView from "@/components/contentPage";
import { contentPages } from "@/lib/content-pages";

export default function PaperPage() {
    return <ContentPageView page={contentPages["security-focused-code"]} />;
}
