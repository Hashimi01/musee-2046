/**
 * Couche métier partagée : les MÊMES données (src/data) et la MÊME logique (src/lib)
 * que le site. Le serveur MCP et l'API du site passent tous les deux par ici.
 */
import { exhibits as legacyExhibits, rooms, tours, getRoom as roomById, getTourById as tourById, type Exhibit as LegacyExhibit } from '@/lib/legacy';
import { VISITOR_NOTES } from './visitor-notes';
import type { Slot } from '@/data/slots';
import type { Reservation } from '@/lib/detective';
import { allSlots, bookingLimit, slotById, slotView, MAX_PLACES_PER_BOOKING } from '@/lib/slots-logic';
import type { Store, StoredBooking } from '../store/types';
import { maskName } from '../security/sanitize';

/** Nos œuvres (src/data/exhibits.json via legacy.ts), avec les commentaires de visiteurs (non fiables). */
export type Exhibit = LegacyExhibit & { visitorNote?: string };
export const exhibits: Exhibit[] = legacyExhibits.map((e) => (VISITOR_NOTES[e.id] ? { ...e, visitorNote: VISITOR_NOTES[e.id] } : e));

export { rooms, tours, allSlots, slotById, tourById, roomById, MAX_PLACES_PER_BOOKING };

export const SITE_URL = (process.env.PUBLIC_SITE_URL ?? 'https://musee-reussites-2046.vercel.app').replace(/\/$/, '');

/** Sans accents, minuscules : « Énergie » et « energie » se retrouvent. */
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function toReservation(b: StoredBooking, mask = true): Reservation {
  return { row: b.ref, id: b.ref, slotId: b.slotId, visitor: mask ? maskName(b.visitor) : b.visitor, places: b.places, createdAt: b.createdAt };
}

/** Réservations nouvelles (site + MCP), lues dans le stockage partagé. */
export async function liveBookings(store: Store): Promise<Reservation[]> {
  const { bookings } = await store.state(Number.MAX_SAFE_INTEGER);
  return bookings.map((b) => toReservation(b));
}

export interface SearchParams {
  query?: string;
  room?: string;
  yearFrom?: number;
  yearTo?: number;
  kind?: 'reel' | 'fiction' | 'tous';
  limit?: number;
}

export function searchExhibits(p: SearchParams): { total: number; results: Exhibit[] } {
  const terms = p.query ? fold(p.query).split(/[\s,;]+/).filter((t) => t.length > 1) : [];
  const scored = exhibits
    .filter((e) => (!p.room || e.room === p.room) && (p.yearFrom === undefined || e.year >= p.yearFrom) && (p.yearTo === undefined || e.year <= p.yearTo))
    .filter((e) => !p.kind || p.kind === 'tous' || (p.kind === 'reel' ? e.real : !e.real))
    .map((e) => {
      if (!terms.length) return { e, score: 1 };
      const room = roomById(e.room);
      const title = fold(e.title);
      const hay = fold([e.description, e.tags.join(' '), e.inventor, e.country, e.impact, room?.name ?? ''].join(' '));
      let score = 0;
      for (const t of terms) {
        const stem = t.length > 5 ? t.slice(0, -1) : t; // « inventions » trouve « invention »
        if (title.includes(stem)) score += 3;
        if (hay.includes(stem)) score += 1;
      }
      return { e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.e.year - b.e.year);
  return { total: scored.length, results: scored.slice(0, p.limit ?? 5).map((x) => x.e) };
}

export const exhibitById = (id: string) => exhibits.find((e) => e.id === id);

/** Visites guidées dont le parcours passe par cette œuvre. */
export const toursForExhibit = (id: string) => tours.filter((t) => t.steps.some((s) => s.exhibitId === id));

const DAY_ORDER = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

export function slotTime(slot: Slot) {
  const [day, hm] = slot.label.split(' ');
  const hour = Number(hm.split(':')[0]);
  const period = hour < 12 ? 'matin' : hour < 17 ? 'apres-midi' : 'soir';
  return { day, time: hm, hour, period, order: DAY_ORDER.indexOf(day) * 100 + hour };
}

export interface Availability {
  slotId: string;
  tourId: string;
  tourTitle: string;
  day: string;
  time: string;
  period: string;
  capacity: number;
  /** ce que la page Réservations affiche par défaut (calcul brut) */
  freeDisplayed: number;
  /** après correction Data Detective (doublons retirés, valeurs manquantes estimées) */
  freeVerified: number;
  /** places encore réservables, au plus MAX_PLACES_PER_BOOKING par réservation */
  maxBookableNow: number;
  anomalies: number;
  verifyUrl: string;
}

export function availabilityFrom(slot: Slot, bookings: Reservation[]): Availability {
  const v = slotView(slot, bookings, []);
  const t = slotTime(slot);
  const tour = tourById(slot.tourId)!;
  const newPlaces = bookings.filter((b) => b.slotId === slot.id).reduce((s, b) => s + (b.places ?? 0), 0);
  const remaining = Math.max(0, bookingLimit(slot) - newPlaces);
  return {
    slotId: slot.id,
    tourId: slot.tourId,
    tourTitle: tour.title,
    day: t.day,
    time: t.time,
    period: t.period,
    capacity: slot.capacity,
    freeDisplayed: v.report.before.free,
    freeVerified: v.report.after.free,
    maxBookableNow: Math.min(MAX_PLACES_PER_BOOKING, remaining),
    anomalies: v.report.anomalies.length,
    verifyUrl: `${SITE_URL}/reservations/${slot.id}/verifier`,
  };
}

export async function availability(store: Store, slot: Slot) {
  return availabilityFrom(slot, await liveBookings(store));
}
