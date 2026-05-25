import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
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
