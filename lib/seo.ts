import type { Metadata } from "next";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.nap-code.com")
    .trim()
    .replace(/^http:\/\//, "https://")
    .replace(/\/$/, "");

export function absoluteUrl(path = "") {
    if (/^https?:\/\//.test(path)) return path;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${siteUrl}${cleanPath}`;
}

export function pageMetadata({
    title,
    description,
    path,
    image = "/images/enterprise.svg",
    noIndex = false,
}: {
    title: string;
    description: string;
    path: string;
    image?: string;
    noIndex?: boolean;
}): Metadata {
    const url = absoluteUrl(path);

    return {
        title,
        description,
        alternates: {
            canonical: url,
        },
        openGraph: {
            title,
            description,
            url,
            siteName: "Nap Code",
            type: "website",
            images: [{ url: absoluteUrl(image), width: 1200, height: 630, alt: title }],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [absoluteUrl(image)],
        },
        robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    };
}
