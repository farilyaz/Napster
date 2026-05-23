import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "Finishing sign in",
    description: "Completes Nap Code authentication.",
    path: "/auth/callback",
    noIndex: true,
});

export default function AuthCallbackLayout({ children }: { children: React.ReactNode }) {
    return children;
}
