"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Sticky header: content scrolls under it; the shadow appears only after scrolling. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <Link prefetch={false} href="/" className="brand" aria-label="Musée 2046, accueil">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">Musée 2046</span>
      </Link>
      <nav aria-label="Navigation principale">
        <Link prefetch={false} href="/salles" className="nav-link">
          Les salles
        </Link>
      </nav>
    </header>
  );
}
