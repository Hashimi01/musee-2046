import type { Metadata } from "next";
import Link from "next/link";
import { EXAMPLES } from "@/lib/guide/examples";
import { GUIDE_MODEL } from "@/lib/guide/llm";
import { MAX_QUESTION_LENGTH } from "@/lib/guide/types";
import styles from "./copilote.module.css";

export const metadata: Metadata = {
  title: "Comment marche notre copilote ? | Musée 2046",
  description: "Le modèle, les données envoyées, le nombre d'appels IA et les limites du guide du Musée 2046.",
};

export default function CopilotePage() {
  return (
    <div className={styles.page}>
      <p className={styles.kicker}>Transparence</p>
      <h1 className={styles.h1}>Comment marche notre copilote ?</h1>
      <p className={styles.lead}>
        Le guide répond à une seule question : <strong>«Qu'est-ce que je vois ici, et pourquoi est-ce important ?»</strong>{" "}
        Il lit la fiche de l'œuvre que vous regardez, et rien d'autre.
      </p>

      <dl className={styles.facts}>
        <div className={styles.row}>
          <dt>Modèle</dt>
          <dd>
            Claude (<code>{GUIDE_MODEL}</code>), d'Anthropic, réglé sur un effort de réflexion faible.
          </dd>
        </div>
        <div className={styles.row}>
          <dt>Appels IA par usage</dt>
          <dd>
            <strong>1 appel par question, ou 0 si la réponse est en cache</strong> : la même question sur la même œuvre
            reçoit la réponse déjà donnée, gardée 24&nbsp;h. Jamais de nouvel essai automatique. 0 appel quand vous ouvrez
            une page, 0 appel en mode sans IA.
          </dd>
        </div>
        <div className={styles.row}>
          <dt>Données envoyées</dt>
          <dd>
            Votre question (au plus {MAX_QUESTION_LENGTH} caractères) et la fiche publique de l'œuvre : titre, année,
            salle, description. Aucun compte, aucun cookie, aucun historique de conversation, aucune donnée personnelle.
          </dd>
        </div>
        <div className={styles.row}>
          <dt>Ce qui reste sur le serveur</dt>
          <dd>
            La clé API. Le navigateur appelle <code>/api/guide</code> sur notre serveur, qui appelle le modèle. Vous pouvez
            le vérifier dans DevTools → Réseau : aucune clé n'apparaît.
          </dd>
        </div>
        <div className={styles.row}>
          <dt>Quand il doute</dt>
          <dd>
            Chaque réponse porte un badge : <em>Sûr</em> (tout vient de la fiche), <em>Pas sûr</em> (la fiche ne suffit
            pas) ou <em>Hors de la fiche</em> (il refuse plutôt que d'inventer).
          </dd>
        </div>
        <div className={styles.row}>
          <dt>Mode sans IA</dt>
          <dd>
            Si le modèle est absent, lent (plus de 12 s), en erreur ou refuse, le guide répond à partir de la fiche, avec
            des réponses écrites à l'avance. Le musée reste entièrement visitable.
          </dd>
        </div>
        <div className={styles.row}>
          <dt>Accessibilité</dt>
          <dd>
            Tout se fait au clavier (Tab, Entrée, Échap efface la question). Les réponses sont annoncées par les lecteurs
            d'écran (zone <code>aria-live</code>).
          </dd>
        </div>
      </dl>

      <h2 className={styles.h2}>Limites connues</h2>
      <ul className={styles.list}>
        <li>Il ne connaît que la fiche de l'œuvre : pas d'Internet, pas d'actualité.</li>
        <li>Les œuvres après 2026 sont imaginées : il le rappelle, mais ce ne sont pas des faits.</li>
        <li>Un modèle de langue peut se tromper même avec le badge «Sûr» : la fiche fait foi.</li>
        <li>Il ne se souvient pas de vos questions précédentes.</li>
        <li>La limite de 8 questions par minute est comptée par serveur, pas de manière globale.</li>
      </ul>

      <h2 className={styles.h2}>3 exemples pour tester</h2>
      <ol className={styles.examples}>
        {EXAMPLES.map((ex) => (
          <li key={ex.label} className={styles.example} data-trap={ex.trap ? "" : undefined}>
            <p className={styles.exLabel}>{ex.label}</p>
            <p className={styles.exQ}>«{ex.question}»</p>
            <p className={styles.exExpected}>
              <span>Résultat attendu : </span>
              {ex.expected}
            </p>
          </li>
        ))}
      </ol>

      <Link href="/" className={styles.back} prefetch={false}>
        Retour au musée
      </Link>
    </div>
  );
}
