import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "Dashboard",
    description: "Private Nap Code dashboard for usage, billing, members, and account settings.",
    path: "/dashboard",
    noIndex: true,
});

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return children;
}
