/**
 * Data Detective — logique pure, sans dépendance à l'interface.
 *
 * Résultat vérifié : « places libres » d'un créneau de visite guidée.
 * Règle affichée : places libres = capacité − somme des places réservées.
 *
 * Le calcul « naïf » (celui que l'application affichait) additionne toutes les
 * lignes telles qu'elles sont stockées, et compte une valeur manquante pour 0.
 * detectAnomalies() repère ce qui fausse ce calcul ; applyCorrections() produit
 * le jeu de données corrigé ; le résultat estimé est recalculé avec la même règle.
 */

export interface Reservation {
  /** identifiant unique de la LIGNE stockée (L01, L02…) */
  row: string;
  /** référence de la réservation (R-0412). Deux lignes avec la même référence = doublon. */
  id: string;
  slotId: string;
  visitor: string;
  /** nombre de places ; null = valeur manquante */
  places: number | null;
  createdAt: string;
}

export type AnomalyType = 'duplicate' | 'missing' | 'inconsistent';

export interface Anomaly {
  type: AnomalyType;
  /** clé stable, utile pour rattacher une décision */
  key: string;
  reservationId: string;
  /** lignes concernées (la première est celle qu'on garde pour un doublon) */
  rows: string[];
  /** lignes que la correction propose de retirer ou de modifier */
  affectedRows: string[];
  /** effet de la correction sur le nombre de places réservées (négatif = moins de places réservées) */
  reservedDelta: number;
  /** la correction est-elle une estimation (valeur supposée) plutôt qu'une certitude ? */
  estimated: boolean;
}

export interface FreeResult {
  capacity: number;
  reserved: number;
  free: number;
}

/** Valeur retenue pour une réservation sans nombre de places : une réservation porte au moins 1 place. */
export const MISSING_PLACES_ESTIMATE = 1;

const isValidPlaces = (p: number | null | undefined): p is number =>
  typeof p === 'number' && Number.isFinite(p);

/** Calcul tel qu'affiché : on additionne chaque ligne, une valeur manquante compte pour 0. */
export function computeFree(capacity: number, reservations: Reservation[]): FreeResult {
  const reserved = reservations.reduce((sum, r) => sum + (isValidPlaces(r.places) ? r.places : 0), 0);
  return { capacity, reserved, free: capacity - reserved };
}

export function detectAnomalies(reservations: Reservation[], capacity?: number): Anomaly[] {
  const anomalies: Anomaly[] = [];

  // 1) Doublons : même référence de réservation sur plusieurs lignes,
  //    ou même visiteur + même horodatage + même nombre de places sous deux références.
  const groups = new Map<string, Reservation[]>();
  for (const r of reservations) {
    const list = groups.get(r.id) ?? [];
    list.push(r);
    groups.set(r.id, list);
  }
  const seenSignature = new Map<string, Reservation>();
  for (const [id, list] of groups) {
    if (list.length > 1) {
      const [, ...extra] = list;
      anomalies.push({
        type: 'duplicate',
        key: `duplicate:${id}`,
        reservationId: id,
        rows: list.map((r) => r.row),
        affectedRows: extra.map((r) => r.row),
        reservedDelta: -extra.reduce((s, r) => s + (isValidPlaces(r.places) ? r.places : 0), 0),
        estimated: false,
      });
    }
    const first = list[0];
    const sig = `${first.slotId}|${first.visitor.trim().toLowerCase()}|${first.createdAt}|${first.places}`;
    const twin = seenSignature.get(sig);
    if (twin && twin.id !== first.id) {
      anomalies.push({
        type: 'duplicate',
        key: `duplicate:${twin.id}+${first.id}`,
        reservationId: first.id,
        rows: [twin.row, first.row],
        affectedRows: [first.row],
        reservedDelta: -(isValidPlaces(first.places) ? first.places : 0),
        estimated: true, // deux références différentes : doublon probable, pas certain
      });
    } else if (!twin) {
      seenSignature.set(sig, first);
    }
  }

  // 2) Valeurs manquantes et 3) incohérences, sur les lignes non doublonnées.
  const duplicateRows = new Set(anomalies.flatMap((a) => a.affectedRows));
  for (const r of reservations) {
    if (duplicateRows.has(r.row)) continue;
    if (!isValidPlaces(r.places)) {
      anomalies.push({
        type: 'missing',
        key: `missing:${r.row}`,
        reservationId: r.id,
        rows: [r.row],
        affectedRows: [r.row],
        reservedDelta: MISSING_PLACES_ESTIMATE, // comptée 0 à tort, on suppose au moins 1
        estimated: true,
      });
    } else if (r.places <= 0 || !Number.isInteger(r.places) || (capacity !== undefined && r.places > capacity)) {
      anomalies.push({
        type: 'inconsistent',
        key: `inconsistent:${r.row}`,
        reservationId: r.id,
        rows: [r.row],
        affectedRows: [r.row],
        reservedDelta: -r.places, // ligne écartée du calcul, à confirmer
        estimated: true,
      });
    }
  }

  return anomalies;
}

/** Applique les corrections proposées pour les anomalies données. Ne modifie pas l'entrée. */
export function applyCorrections(reservations: Reservation[], anomalies: Anomaly[]): Reservation[] {
  const remove = new Set<string>();
  const fillMissing = new Set<string>();
  for (const a of anomalies) {
    if (a.type === 'missing') a.affectedRows.forEach((r) => fillMissing.add(r));
    else a.affectedRows.forEach((r) => remove.add(r));
  }
  return reservations
    .filter((r) => !remove.has(r.row))
    .map((r) => (fillMissing.has(r.row) ? { ...r, places: MISSING_PLACES_ESTIMATE } : r));
}

export interface CheckReport {
  before: FreeResult;
  after: FreeResult;
  delta: number; // after.free - before.free
  anomalies: Anomaly[];
  corrected: Reservation[];
}

/** Rejoue le contrôle complet : résultat initial → anomalies → résultat estimé après correction. */
export function runCheck(capacity: number, reservations: Reservation[]): CheckReport {
  const before = computeFree(capacity, reservations);
  const anomalies = detectAnomalies(reservations, capacity);
  const corrected = applyCorrections(reservations, anomalies);
  const after = computeFree(capacity, corrected);
  return { before, after, delta: after.free - before.free, anomalies, corrected };
}
