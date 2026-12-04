// Musée 2046 UI kit: one look for every page. See ./README.md.
import type { ComponentProps, ReactNode } from "react";
import s from "./ui.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/** Page title block: optional badge, h1 (use <em> for the accent word), lead text. */
export function PageHeader({ badge, title, lead, children }: { badge?: ReactNode; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className={s.pageHeader}>
      {badge && <Badge>{badge}</Badge>}
      <h1>{title}</h1>
      {lead && <p>{lead}</p>}
      {children}
    </header>
  );
}

/** A band of content with the site's width and spacing. */
export function Section({ title, className, children, ...rest }: ComponentProps<"section"> & { title?: ReactNode }) {
  return (
    <section className={cx(s.section, className)} {...rest}>
      {title && <h2 className={s.title}>{title}</h2>}
      {children}
    </section>
  );
}

/** Box. tone: default (dark surface), accent (highlighted), paper (like a cartel). */
export function Card({ tone = "default", className, ...rest }: ComponentProps<"div"> & { tone?: "default" | "accent" | "paper" }) {
  return <div className={cx(s.card, tone === "accent" && s.accent, tone === "paper" && s.paper, className)} {...rest} />;
}
export const Box = Card;

/** Responsive grid of cards. */
export function Grid({ className, ...rest }: ComponentProps<"div">) {
  return <div className={cx(s.grid, className)} {...rest} />;
}

type Variant = "primary" | "secondary" | "ghost";
/** Button. Pass href to render a link with the same look. */
export function Button({ variant = "primary", href, className, ...rest }: ComponentProps<"button"> & { variant?: Variant; href?: string }) {
  const c = cx(s.btn, s[variant], className);
  if (href) return <a className={c} href={href}>{rest.children}</a>;
  return <button type="button" className={c} {...rest} />;
}

/** Small status label. */
export function Badge({ tone, className, ...rest }: ComponentProps<"span"> & { tone?: "ok" | "warn" | "danger" }) {
  return <span className={cx(s.badge, tone && s[tone], className)} {...rest} />;
}

/** Toggle / choice pill (set aria-pressed or role="radio" + aria-checked). */
export function Chip({ className, ...rest }: ComponentProps<"button">) {
  return <button type="button" className={cx(s.chip, className)} {...rest} />;
}

/** Label + input (or textarea) + optional hint, accessibly linked. */
export function Field({ id, label, hint, multiline, ...rest }: { id: string; label: ReactNode; hint?: ReactNode; multiline?: boolean } & ComponentProps<"input"> & ComponentProps<"textarea">) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea id={id} className={s.input} aria-describedby={hintId} {...(rest as ComponentProps<"textarea">)} />
      ) : (
        <input id={id} className={s.input} aria-describedby={hintId} {...(rest as ComponentProps<"input">)} />
      )}
      {hint && <span id={hintId} className={s.hint}>{hint}</span>}
    </div>
  );
}
/** Bare input with the kit's look (when the label is elsewhere). */
export function Input({ className, ...rest }: ComponentProps<"input">) {
  return <input className={cx(s.input, className)} {...rest} />;
}

/** Table with header row; scrolls sideways on small screens. */
export function Table({ caption, className, ...rest }: ComponentProps<"table"> & { caption?: ReactNode }) {
  return (
    <div className={s.tableWrap}>
      <table className={cx(s.table, className)} {...rest}>
        {caption && <caption className="sr-only">{caption}</caption>}
        {rest.children}
      </table>
    </div>
  );
}

/** Message box. tone: info (default), ok, warn, danger. */
export function Notice({ tone, title, icon, children }: { tone?: "ok" | "warn" | "danger"; title?: ReactNode; icon?: ReactNode; children?: ReactNode }) {
  return (
    <div className={cx(s.notice, tone && s[tone])} role={tone === "danger" ? "alert" : "status"}>
      <span aria-hidden="true">{icon}</span>
      <div>
        {title && <b>{title}</b>}
        {children}
      </div>
    </div>
  );
}
export const Alert = Notice;

/** A measured number with its label. */
export function Stat({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className={s.stat}>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
