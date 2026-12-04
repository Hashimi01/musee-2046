import type { Metadata } from "next";
import { Shell } from "@/chemin/Shell";

export const metadata: Metadata = { title: "Nos défis · Musée 2046" };

// The two Nuit de l'Info challenges: Copilote Responsable (the guide) and GreenSkill (a light museum).
export default function DefisPage() {
  return (
    <Shell
      page={{ kind: "defis" }}
      footer={
        <a className="cta" href="/">
          Revenir au plan
        </a>
      }
    >
      <div className="page-defis">
        <header className="page-intro">
          <span className="chip">
            <i />
            Nuit de l&apos;Info 2026
          </span>
          <h1>
            Nos <em>défis</em>
          </h1>
          <p>Deux défis, chacun a sa salle dans le musée. Choisissez-en un pour le visiter.</p>
        </header>
        <aside className="defis" id="defis" aria-labelledby="t-defis" />
      </div>
    </Shell>
  );
}
