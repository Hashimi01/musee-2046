import { bookingLimit, slotById, MAX_PLACES_PER_BOOKING } from '@/lib/slots-logic';
import type { Store } from '../store/types';
import { availability, tourById } from './museum';
import { clean, VISITOR_NAME_PATTERN } from '../security/sanitize';

export class DomainError extends Error {
  constructor(message: string, readonly code: 'not_found' | 'invalid' | 'full' | 'forbidden') {
    super(message);
  }
}

export function normalizeVisitor(name: string): string {
  const v = clean(name).replace(/\s+/g, ' ').trim();
  if (!VISITOR_NAME_PATTERN.test(v)) {
    throw new DomainError('Prénom ou pseudonyme invalide : 1 à 30 lettres, espaces, tirets ou apostrophes (pas de chiffres ni de symboles).', 'invalid');
  }
  return v;
}

export function requireSlot(slotId: string) {
  const slot = slotById(slotId);
  if (!slot) throw new DomainError(`Créneau « ${slotId} » introuvable. Appelle list_tours pour obtenir les identifiants valides (ex. S-2030-SAM-14).`, 'not_found');
  return slot;
}

/** Vérifie qu'une réservation est possible maintenant (utilisé par l'aperçu MCP). */
export async function assertBookable(store: Store, slotId: string, places: number) {
  const slot = requireSlot(slotId);
  if (!Number.isInteger(places) || places < 1 || places > MAX_PLACES_PER_BOOKING) {
    throw new DomainError(`Nombre de places invalide : entre 1 et ${MAX_PLACES_PER_BOOKING} par réservation.`, 'invalid');
  }
  const a = await availability(store, slot);
  if (places > a.maxBookableNow) {
    throw new DomainError(
      a.maxBookableNow === 0
        ? `Plus aucune place réservable sur « ${a.tourTitle} », ${a.day} ${a.time}. Propose un autre créneau (list_tours).`
        : `Seulement ${a.maxBookableNow} place(s) réservable(s) sur ce créneau. Réduis le nombre de places ou choisis un autre créneau.`,
      'full',
    );
  }
  return { slot, availability: a };
}

/**
 * Écriture d'une réservation, commune au formulaire du site et à l'outil MCP book_tour.
 * La capacité est revérifiée de façon atomique par le stockage (verrou par créneau en base),
 * et `idempotencyKey` empêche qu'une même confirmation crée deux réservations.
 */
export async function createBooking(store: Store, input: { slotId: string; visitor: string; places: number; source: 'site' | 'mcp'; idempotencyKey?: string }) {
  const slot = requireSlot(input.slotId);
  const visitor = normalizeVisitor(input.visitor);
  if (!Number.isInteger(input.places) || input.places < 1 || input.places > MAX_PLACES_PER_BOOKING) {
    throw new DomainError(`Nombre de places invalide : entre 1 et ${MAX_PLACES_PER_BOOKING}.`, 'invalid');
  }
  const r = await store.book({ slotId: slot.id, visitor, places: input.places, source: input.source, limit: bookingLimit(slot), idempotencyKey: input.idempotencyKey });
  if (!r.ok) {
    throw new DomainError(
      r.remaining === 0 ? 'Ce créneau est complet.' : `Il ne reste que ${r.remaining} place(s) sur ce créneau.`,
      'full',
    );
  }
  return { ...r, visitor, slot, tour: tourById(slot.tourId)! };
}
