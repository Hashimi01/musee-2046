import type { NextConfig } from "next";

// Security headers on every response. Everything the site loads is its own (fonts are self-hosted by
// next/font, the guide, MCP and site APIs are same-origin, the voices are /voix/*.mp3). 'unsafe-inline'
// stays for scripts and styles: Next's inline bootstrap, window.CHEMIN_PAGE and the walk's computed styles;
// a nonce would make every page dynamic (no more static prerendering).
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The first screen's CSS arrives with the HTML (small, ~14 KiB): no render-blocking stylesheet requests.
  experimental: { inlineCss: true },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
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
