import type { MetadataRoute } from "next";

// Web app manifest, ported from vallomar/public/manifest.webmanifest (MIT). Next serves it at /manifest.webmanifest
// and links it from every page (<link rel="manifest">), for both root layouts. Colours = the museum tokens;
// icons = vallomar's icon recoloured with those tokens (public/icons/icon.svg → PNG).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Musée 2046 · Les réussites de l'Humanité",
    short_name: "Musée 2046",
    description: "Un musée en ligne des réussites de l'Humanité, de 2006 à 2046, avec un assistant qui répond même sans Internet.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#070b14",
    theme_color: "#070b14",
    lang: "fr",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Questions sur le musée, hors ligne",
        short_name: "Assistant",
        url: "/assistant",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
