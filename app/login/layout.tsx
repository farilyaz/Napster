import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "Log in",
    description: "Log in to Nap Code with OAuth or email OTP.",
    path: "/login",
    noIndex: true,
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
    return children;
}
