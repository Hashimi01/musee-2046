import type { Confidence } from "@/lib/guide/types";
import styles from "./guide.module.css";

const LABELS: Record<Confidence, string> = {
  sure: "Sûr : tiré de la fiche",
  unsure: "Pas sûr : à vérifier",
  out_of_scope: "Hors de la fiche : rien d'inventé",
};

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  return (
    <span className={styles.badge} data-confidence={confidence}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
        {confidence === "sure" && (
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {confidence === "unsure" && (
          <>
            <path d="M6 6.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3v.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="8" cy="12.3" r=".9" fill="currentColor" />
          </>
        )}
        {confidence === "out_of_scope" && (
          <>
            <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M4.2 11.8l7.6-7.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
      </svg>
      {LABELS[confidence]}
    </span>
  );
}
