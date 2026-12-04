"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MainNav } from "@/components/MainNav";
import { ReturnBar, pageWing } from "@/components/ReturnBar";

/** Sticky header: content scrolls under it; the shadow appears only after scrolling. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [wing, setWing] = useState<string | undefined>();
  useEffect(() => setWing(pageWing(location.pathname)?.wing), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
    <header className="site-header" data-scrolled={scrolled}>
      <Link prefetch={false} href="/" className="brand" aria-label="Musée 2046, accueil">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">Musée 2046</span>
      </Link>
      <MainNav current={wing} />
    </header>
    <ReturnBar />
    </>
  );
}
