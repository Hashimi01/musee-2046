import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "@/chemin/route.css";
import "@/chemin/guide.css";
import "@/components/ui/tokens.css";
import "@/chemin/app.css";

// Root layout of the home («Le chemin»). The other pages keep app/(site)/layout.tsx;
// going from one to the other is a full page load (two root layouts), which is fine here.
const display = Instrument_Serif({ variable: "--nf-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const body = Inter({ variable: "--nf-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Musée 2046 · Le musée des réussites de l'Humanité",
  description:
    "Un musée en ligne des réussites de l'Humanité, de 2006 à 2046 : un chemin lumineux à travers 7 ailes, un audioguide qui répond à partir des cartels, et un musée léger, mesuré par GreenSkill.",
};

export const viewport: Viewport = {
  themeColor: "#070b14",
  viewportFit: "cover",
};

export default function CheminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-v="1" data-motion="on" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
