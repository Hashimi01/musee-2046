import s from "./MainNav.module.css";

// Three entries, on every page: the plan, our challenges, help. On the walk ("/") they scroll; elsewhere they go back to it.
const HELP = [
  "Faites défiler vers le bas : le chemin lumineux vous guide d'aile en aile.",
  "Touchez une œuvre pour la voir de près et poser une question au guide.",
  "Le bouton Écouter lit l'introduction de chaque aile.",
  "Trop de mouvement ? Le bouton Animations les arrête.",
];

export function MainNav({ home }: { home?: boolean }) {
  const base = home ? "" : "/";
  const help = (
    <details className={s.help}>
      <summary>Aide</summary>
      <div className={s.pop}>
        <b>Comment visiter</b>
        <ul>
          {HELP.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </div>
    </details>
  );
  return (
    <nav className={s.nav} aria-label="Navigation principale">
      <ul className={s.list}>
        <li>
          <a href={`${base}#carte`}>Plan</a>
        </li>
        <li>
          <a href={`${base}#defis`}>Nos défis</a>
        </li>
        <li>{help}</li>
      </ul>
    </nav>
  );
}
