import { absoluteUrl, siteUrl } from "@/lib/seo";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: ["GPTBot", "Google-Extended", "CCBot", "Bytespider", "Amazonbot"],
                allow: "/",
            },
            {
                userAgent: "*",
                allow: "/",
                disallow: ["/api/", "/dashboard", "/login", "/auth/callback"],
            },
        ],
        sitemap: absoluteUrl("/sitemap.xml"),
        host: siteUrl,
    };
}
