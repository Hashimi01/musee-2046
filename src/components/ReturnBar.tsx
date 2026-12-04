"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import s from "./ReturnBar.module.css";

// Each tool page is a place on the walk. «← Revenir à la visite» brings you back to the same spot:
// chemin.js stored where you were when you left (sessionStorage "m2046-return"); without it, to the page's wing.
const WINGS: { prefix: string; wing: string; n: number; label: string }[] = [
  { prefix: "/reservations", wing: "billetterie", n: 1, label: "Billetterie" },
  { prefix: "/assistant", wing: "accueil", n: 2, label: "Le Guide" },
  { prefix: "/copilote", wing: "accueil", n: 2, label: "Le Guide" },
  { prefix: "/mcp", wing: "machines", n: 8, label: "Machines" },
];
type Spot = { wing: string; n: number; label: string; stored: boolean };

export function ReturnBar() {
  const [spot, setSpot] = useState<Spot | null>(null);

  useEffect(() => {
    const path = location.pathname;
    const home = WINGS.find((h) => path === h.prefix || path.startsWith(`${h.prefix}/`));
    let saved: { wing?: unknown; n?: unknown; label?: unknown } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem("m2046-return") || "null");
    } catch {}
    const ok = saved && typeof saved.wing === "string" && typeof saved.n === "number" && typeof saved.label === "string";
    // the stored spot only counts if you came from this page's wing (or the page has none)
    if (ok && (!home || home.wing === saved!.wing)) setSpot({ wing: saved!.wing as string, n: saved!.n as number, label: saved!.label as string, stored: true });
    else setSpot(home ? { ...home, stored: false } : { wing: "billetterie", n: 1, label: "Billetterie", stored: false });
  }, []);

  return (
    <a className={s.bar} href={spot ? `/${spot.stored ? "?retour=1" : ""}#w-${spot.wing}` : "/"}>
      <ArrowLeft size={16} aria-hidden="true" />
      {spot ? `Revenir à la visite (Salle ${spot.n} · ${spot.label})` : "Revenir à la visite"}
    </a>
  );
}
