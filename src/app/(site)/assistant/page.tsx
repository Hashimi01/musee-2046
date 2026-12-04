import type { Metadata } from "next";
import Assistant from "./Assistant";

export const metadata: Metadata = {
  title: "Questions sur le musée, hors ligne | Musée 2046",
  description:
    "Un assistant qui répond aux questions sur tout le musée, même sans Internet : petite base locale, aucun modèle d'IA, sources citées.",
};

export default function AssistantPage() {
  return <Assistant />;
}
