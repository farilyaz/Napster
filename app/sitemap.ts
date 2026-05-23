import { contentPages } from "@/lib/content-pages";
import { docsSlugs } from "@/lib/docs-pages";
import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.nap-code.com")
    .trim()
    .replace(/^http:\/\//, "https://")
    .replace(/\/$/, "");

const staticRoutes = [
    "",
    "/blogs",
    "/research",
    "/docs/overview",
    "/pricing",
    "/enterprise",
    "/privacy",
    "/tc",
    "/data-usage",
];

function sitemapEntry(path: string, priority = 0.7): MetadataRoute.Sitemap[number] {
    return {
        url: `${siteUrl}${path}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority,
    };
}

export default function sitemap(): MetadataRoute.Sitemap {
    const contentRoutes = Object.values(contentPages).map((page) => page.href);
    const docsRoutes = docsSlugs
        .filter((slug) => slug !== "overview")
        .map((slug) => `/docs/${slug}`);

    return [
        ...staticRoutes.map((route, index) => sitemapEntry(route, index === 0 ? 1 : 0.8)),
        ...docsRoutes.map((route) => sitemapEntry(route, 0.7)),
        ...contentRoutes.map((route) => sitemapEntry(route, 0.75)),
    ];
}
