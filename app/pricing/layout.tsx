import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "Pricing",
    description: "Choose a Nap Code plan for secure CLI coding workflows, usage tracking, and security-aware development.",
    path: "/pricing",
});

export default function PricingLayout({ children }: { children: React.ReactNode }) {
    return children;
}
