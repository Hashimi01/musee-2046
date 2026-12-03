"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface Props {
  position: number;
  total: number;
  prevHref: string | null;
  nextHref: string | null;
}

/** Previous / next with a progress bar; the left and right arrow keys also move. */
export function TourNav({ position, total, prevHref, nextHref }: Props) {
  const router = useRouter();
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  // The bar is "stuck" (content passes under it) while its natural place is below the screen.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight" && nextHref) router.push(nextHref);
      if (e.key === "ArrowLeft" && prevHref) router.push(prevHref);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, prevHref, nextHref]);

  return (
    <>
    <nav className="tour-nav" aria-label="Visite guidée" data-stuck={stuck}>
      <div className="tour-progress">
        <span className="tour-count">
          <span className="sr-only">Œuvre </span>
          {position}
          <span className="tour-total"> / {total}</span>
        </span>
        <div
          className="tour-bar"
          role="progressbar"
          aria-label="Progression de la visite"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={position}
        >
          <div className="tour-bar-fill" style={{ transform: `scaleX(${position / total})` }} />
        </div>
      </div>
      <div className="tour-buttons">
        {prevHref ? (
          <Link prefetch={false} href={prevHref} className="btn btn-ghost" rel="prev">
            <ArrowLeft aria-hidden="true" size={18} />
            Précédente
          </Link>
        ) : (
          <span />
        )}
        {nextHref ? (
          <Link href={nextHref} className="btn btn-primary" rel="next">
            Suivante
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
        ) : (
          <Link prefetch={false} href="/" className="btn btn-primary">
            Fin de la visite
          </Link>
        )}
      </div>
    </nav>
    <div ref={sentinel} className="tour-sentinel" aria-hidden="true" />
    </>
  );
}
