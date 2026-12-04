import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "../globals.css";
import "@/components/ui/tokens.css";

const display = Instrument_Serif({
  variable: "--nf-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const body = Inter({
  variable: "--nf-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Musée 2046 · Les réussites de l'Humanité",
  description:
    "Un musée en ligne des réussites de l'Humanité, de 2006 à 2046 : une visite guidée en 25 œuvres et 5 salles.",
};

export const viewport: Viewport = {
  themeColor: "#070b14",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip-link" href="#contenu">
          Aller au contenu
        </a>
        <SiteHeader />
        <main id="contenu" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
