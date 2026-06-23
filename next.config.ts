import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  images: {
    minimumCacheTTL: 2678400,
    localPatterns: [
      {
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/research/orchestration-systems",
        destination: "/research/security-risks",
        permanent: true,
      },
      {
        source: "/research/advanced-graphic-memory",
        destination: "/research/embedded-iot",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
