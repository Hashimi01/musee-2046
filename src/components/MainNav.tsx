import { WINGS } from "@/chemin/wings";
import { MessageCircleQuestion } from "lucide-react";
import s from "./MainNav.module.css";

// On every page: the plan, every room by name, our challenges, help. Desktop: inline. Mobile: one «Menu».
// On the walk ("/") links scroll and chemin.js marks the room you are in; elsewhere `current` marks the page's wing.
const HELP = [
  "Faites défiler vers le bas : le chemin lumineux vous guide d'aile en aile.",
  "Touchez une œuvre pour la voir de près et poser une question au guide.",
  "Le bouton Écouter lit l'introduction de chaque aile.",
  "Trop de mouvement ? Le bouton Animations les arrête.",
];

export function MainNav({ home, current }: { home?: boolean; current?: string }) {
  const base = home ? "" : "/";
  const rooms = (
    <ol className={s.rooms}>
      {WINGS.map((w) => (
        <li key={w.id}>
          <a href={`${base}#w-${w.id}`} data-nav-wing={w.id} aria-current={current === w.id ? "location" : undefined}>
            <span className="sr-only">Étape </span>
            <span className={s.n}>{w.n}</span>
            <span className="sr-only"> — </span>
            <span>
              <span>{w.name}</span>
              {w.defi && (
                <>
                  <span className="sr-only"> — </span>
                  <small>défi {w.defi}</small>
                </>
              )}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
  const help = (
    <div className={s.helpText}>
      <b>Comment visiter</b>
      <ul>
        {HELP.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
    </div>
  );
  // Copilote Responsable: on the walk it opens the guide in front of the current work (or the home guide);
  // elsewhere it goes back to the home guide (chemin.js handles #demander).
  const ask = (
    <a className={s.ask} href={`${base}#demander`} data-ask-guide aria-label="Demander au guide (Copilote Responsable)">
      <MessageCircleQuestion size={18} aria-hidden="true" />
      <span className={s.askText}>Demander au guide</span>
    </a>
  );
  return (
    <nav className={s.nav} aria-label="Navigation principale">
      <ul className={s.inline}>
        <li>
          <details className={s.dd}>
            <summary>Plan</summary>
            <div className={s.pop}>
              <a className={s.top} href={`${base}#carte`}>Voir le plan du musée</a>
              <p className={s.label}>Toutes les salles</p>
              {rooms}
            </div>
          </details>
        </li>
        <li>{ask}</li>
        <li>
          <a href={`${base}#defis`}>Nos défis</a>
        </li>
        <li>
          <details className={s.dd}>
            <summary>Aide</summary>
            <div className={s.pop}>{help}</div>
          </details>
        </li>
      </ul>
      <span className={s.mobile}>{ask}</span>
      <details className={`${s.dd} ${s.mobile}`}>
        <summary>Menu</summary>
        <div className={s.pop}>
          <a className={s.top} href={`${base}#carte`}>Plan du musée</a>
          <a className={s.top} href={`${base}#defis`}>Nos défis</a>
          <p className={s.label}>Toutes les salles</p>
          {rooms}
          <details className={s.sub}>
            <summary>Aide</summary>
            {help}
          </details>
        </div>
      </details>
    </nav>
  );
}
