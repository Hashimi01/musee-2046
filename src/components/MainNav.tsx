import s from "./MainNav.module.css";

// The same 4 entries on every page. Desktop: inline links. Mobile: one «Menu» (no script needed).
export const NAV = [
  { href: "/", label: "Le musée" },
  { href: "/reservations", label: "Réserver" },
  { href: "/assistant", label: "Assistant hors ligne" },
  { href: "/mcp", label: "Pour les IA" },
];

export function MainNav({ current }: { current?: string }) {
  const links = NAV.map((n) => (
    <li key={n.href}>
      <a href={n.href} aria-current={current === n.href ? "page" : undefined}>
        {n.label}
      </a>
    </li>
  ));
  return (
    <nav className={s.nav} aria-label="Navigation principale">
      <ul className={s.inline}>{links}</ul>
      <details className={s.menu}>
        <summary>Menu</summary>
        <ul>{links}</ul>
      </details>
    </nav>
  );
}
