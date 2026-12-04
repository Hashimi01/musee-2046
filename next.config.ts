import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The old one-page tour moved: one page per room and per work.
  async redirects() {
    return [
      { source: "/visite/:id", destination: "/oeuvre/:id", permanent: true },
      { source: "/salles", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
