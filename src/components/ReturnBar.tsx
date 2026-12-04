"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Map } from "lucide-react";
import { PAGE_WING, WINGS } from "@/chemin/wings";
import s from "./ReturnBar.module.css";

// Under the header of every tool page: where you are (breadcrumb), «Continuer la visite» (back to the
// same spot: chemin.js stored it in sessionStorage "m2046-return"), and «Retour au plan du musée».
type Spot = { wing: string; stored: boolean; page?: string };

export function pageWing(path: string) {
  return PAGE_WING.find((h) => path === h.prefix || path.startsWith(`${h.prefix}/`));
}

export function ReturnBar() {
  const [spot, setSpot] = useState<Spot | null>(null);

  useEffect(() => {
    const home = pageWing(location.pathname);
    let saved: { wing?: unknown } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem("m2046-return") || "null");
    } catch {}
    const wing = typeof saved?.wing === "string" && WINGS.some((w) => w.id === saved!.wing) ? (saved.wing as string) : null;
    // the stored spot only counts if you came from this page's wing (or the page has none)
    if (wing && (!home || home.wing === wing)) setSpot({ wing, stored: true, page: home?.page });
    else setSpot({ wing: home?.wing ?? "billetterie", stored: false, page: home?.page });
  }, []);

  const w = WINGS.find((x) => x.id === spot?.wing);
  const back = spot ? `/${spot.stored ? "?retour=1" : ""}#w-${spot.wing}` : "/";
  return (
    <div className={s.bar}>
      <nav aria-label="Fil d'Ariane" className={s.crumbs}>
        <ol>
          <li>
            <a href="/#carte">Musée 2046</a>
          </li>
          {w && (
            <li>
              <a href={`/#w-${w.id}`}>
                Salle {w.n} · {w.name}
              </a>
            </li>
          )}
          {spot?.page && (
            <li>
              <span aria-current="page">{spot.page}</span>
            </li>
          )}
        </ol>
      </nav>
      <div className={s.actions}>
        <a className={s.primary} href={back}>
          <ArrowLeft size={16} aria-hidden="true" />
          {w ? `Revenir à la visite (Salle ${w.n})` : "Revenir à la visite"}
        </a>
        <a className={s.secondary} href="/#carte" aria-label="Retour au plan du musée">
          <Map size={16} aria-hidden="true" />
          <span className={s.long}>Retour au plan du musée</span>
          <span className={s.short} aria-hidden="true">Plan</span>
        </a>
      </div>
    </div>
  );
}
