import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // One walk on "/": the old room pages and /defis now point at their place on it.
  async redirects() {
    return [
      { source: "/visite/:id", destination: "/oeuvre/:id", permanent: true },
      { source: "/salles", destination: "/", permanent: false },
      { source: "/salles/:id", destination: "/#w-:id", permanent: false },
      { source: "/defis", destination: "/#defis", permanent: false },
    ];
  },
};

export default nextConfig;
