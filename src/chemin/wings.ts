/** The 9 wings in walking order, by name (same order as public/chemin.js). Room titles are copied from
 *  src/data/exhibits.json so the client header does not ship the whole collection (test/wings.test.mjs checks they match). */
export const WINGS: { id: string; n: number; name: string; defi?: string }[] = [
  { id: "billetterie", name: "Billetterie", defi: "Data Detective" },
  { id: "accueil", name: "Le Guide", defi: "Copilote Responsable · Frugal AI" },
  { id: "sante", name: "Soigner" },
  { id: "espace", name: "Explorer" },
  { id: "climat", name: "Préserver" },
  { id: "savoir", name: "Comprendre" },
  { id: "humain", name: "Partager" },
  { id: "machines", name: "Salle des machines", defi: "IA qu'à demander" },
  { id: "coulisses", name: "Coulisses · sobriété", defi: "GreenSkill" },
].map((w, i) => ({ ...w, n: i + 1 }));

/** Which wing a tool page belongs to. */
export const PAGE_WING: { prefix: string; wing: string; page: string }[] = [
  { prefix: "/reservations", wing: "billetterie", page: "Réservations" },
  { prefix: "/assistant", wing: "accueil", page: "Questions hors ligne" },
  { prefix: "/copilote", wing: "accueil", page: "Comment marche le guide" },
  { prefix: "/mcp", wing: "machines", page: "Journal des IA" },
];
