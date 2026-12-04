/**
 * Logique pure des créneaux, partagée par le site (navigateur) et le serveur MCP (Node).
 * Aucune dépendance à React ni au stockage : on lui donne les réservations, elle calcule.
 */
import type { Reservation } from './detective';
import { runCheck, type CheckReport } from './detective';
import { seedReservations, slots, type Slot } from '../data/slots';

export type DecisionStatus = 'corrige' | 'a-verifier';

export interface Decision {
  id: string;
  slotId: string;
  anomalyKeys: string[];
  status: DecisionStatus;
  reason: string;
  decidedBy: string;
  at: string; // ISO
  before: number;
  after: number;
}

export type TrustStatus = 'ok' | 'anomalie' | 'corrige' | 'a-verifier';

export interface SlotView {
  slot: Slot;
  reservations: Reservation[];
  report: CheckReport;
  decision?: Decision;
  status: TrustStatus;
  /** nombre affiché à l'utilisateur, selon la décision prise */
  displayedFree: number;
}

/** Nombre maximum de places par réservation, partout (site et MCP). */
export const MAX_PLACES_PER_BOOKING = 6;

export function reservationsForSlot(slotId: string, bookings: Reservation[]) {
  return [...seedReservations, ...bookings].filter((r) => r.slotId === slotId);
}

const sameKeys = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

export function slotView(slot: Slot, bookings: Reservation[], decisions: Decision[]): SlotView {
  const reservations = reservationsForSlot(slot.id, bookings);
  const report = runCheck(slot.capacity, reservations);
  const keys = report.anomalies.map((a) => a.key);
  const decision = [...decisions].reverse().find((d) => d.slotId === slot.id && sameKeys(d.anomalyKeys, keys));
  let status: TrustStatus = 'ok';
  if (report.anomalies.length) status = decision ? decision.status : 'anomalie';
  const displayedFree = status === 'corrige' ? report.after.free : report.before.free;
  return { slot, reservations, report, decision, status, displayedFree };
}

/**
 * Plafond de places « nouvelles » pour un créneau : capacité moins les réservations
 * historiques une fois corrigées par Data Detective (le doublon R-0412 ne bloque pas une place).
 * C'est la limite que la base applique de façon atomique.
 */
export function bookingLimit(slot: Slot): number {
  const seed = seedReservations.filter((r) => r.slotId === slot.id);
  return runCheck(slot.capacity, seed).after.free;
}

export const allSlots = slots;
export const slotById = (id: string) => slots.find((s) => s.id === id);
