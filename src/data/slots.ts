import type { Reservation } from '../lib/detective';

export interface Slot {
  id: string;
  tourId: string;
  label: string; // ex. « samedi 14:00 »
  capacity: number;
  /** true = créneau de démonstration Data Detective (anomalie volontaire) */
  demo?: 'duplicate' | 'missing';
}

// Ported from vallomar: slot ids, capacities and reservations unchanged. Only tourId points to OUR tours
// (src/lib/legacy.ts): inventions-2030 → le-chemin, afrique-invente → salle-climat, curiosites → salle-savoir.
export const slots: Slot[] = [
  { id: 'S-2030-SAM-14', tourId: 'le-chemin', label: 'samedi 14:00', capacity: 40, demo: 'duplicate' },
  { id: 'S-2030-DIM-11', tourId: 'le-chemin', label: 'dimanche 11:00', capacity: 25 },
  { id: 'S-AFR-SAM-10', tourId: 'salle-climat', label: 'samedi 10:00', capacity: 30, demo: 'missing' },
  { id: 'S-AFR-DIM-16', tourId: 'salle-climat', label: 'dimanche 16:00', capacity: 30 },
  { id: 'S-CUR-SAM-17', tourId: 'salle-savoir', label: 'samedi 17:00', capacity: 20 },
];

export const DEMO_SLOT_ID = 'S-2030-SAM-14';

/**
 * Jeu de données initial. Chaque ligne a un identifiant de ligne unique (`row`)
 * distinct de la référence de réservation (`id`) : c'est ce qui permet de
 * repérer qu'une même réservation a été enregistrée deux fois.
 *
 * Créneau démo « samedi 14:00 » (capacité 40) :
 *   10 réservations réelles = 27 places.
 *   R-0412 (1 place) a été enregistrée deux fois → le système compte 28 places
 *   et affiche 12 places libres au lieu de 13.
 */
export const seedReservations: Reservation[] = [
  // Inventions 2030, samedi 14:00 — capacité 40
  { row: 'L01', id: 'R-0401', slotId: 'S-2030-SAM-14', visitor: 'Aminetou', places: 4, createdAt: '2026-11-28T09:12:00Z' },
  { row: 'L02', id: 'R-0403', slotId: 'S-2030-SAM-14', visitor: 'Lucas', places: 2, createdAt: '2026-11-28T10:40:00Z' },
  { row: 'L03', id: 'R-0405', slotId: 'S-2030-SAM-14', visitor: 'Fatimetou', places: 3, createdAt: '2026-11-29T08:05:00Z' },
  { row: 'L04', id: 'R-0412', slotId: 'S-2030-SAM-14', visitor: 'Mariem', places: 1, createdAt: '2026-11-29T14:31:07Z' },
  { row: 'L05', id: 'R-0418', slotId: 'S-2030-SAM-14', visitor: 'Classe de 4e B', places: 5, createdAt: '2026-11-30T07:50:00Z' },
  { row: 'L06', id: 'R-0412', slotId: 'S-2030-SAM-14', visitor: 'Mariem', places: 1, createdAt: '2026-11-29T14:31:07Z' },
  { row: 'L07', id: 'R-0421', slotId: 'S-2030-SAM-14', visitor: 'Yacoub', places: 2, createdAt: '2026-11-30T16:22:00Z' },
  { row: 'L08', id: 'R-0427', slotId: 'S-2030-SAM-14', visitor: 'Chloé', places: 3, createdAt: '2026-12-01T11:03:00Z' },
  { row: 'L09', id: 'R-0430', slotId: 'S-2030-SAM-14', visitor: 'Famille Ould Ahmed', places: 4, createdAt: '2026-12-01T18:47:00Z' },
  { row: 'L10', id: 'R-0436', slotId: 'S-2030-SAM-14', visitor: 'Hugo', places: 1, createdAt: '2026-12-02T09:15:00Z' },
  { row: 'L11', id: 'R-0439', slotId: 'S-2030-SAM-14', visitor: 'Khadijetou', places: 2, createdAt: '2026-12-02T20:30:00Z' },

  // Inventions 2030, dimanche 11:00 — capacité 25 (propre)
  { row: 'L12', id: 'R-0502', slotId: 'S-2030-DIM-11', visitor: 'Sidi', places: 2, createdAt: '2026-11-29T12:00:00Z' },
  { row: 'L13', id: 'R-0507', slotId: 'S-2030-DIM-11', visitor: 'Emma', places: 3, createdAt: '2026-11-30T15:10:00Z' },
  { row: 'L14', id: 'R-0511', slotId: 'S-2030-DIM-11', visitor: 'Brahim', places: 1, createdAt: '2026-12-01T09:45:00Z' },

  // Afrique invente, samedi 10:00 — capacité 30 (une valeur manquante)
  { row: 'L15', id: 'R-0601', slotId: 'S-AFR-SAM-10', visitor: 'Oumar', places: 3, createdAt: '2026-11-27T10:00:00Z' },
  { row: 'L16', id: 'R-0604', slotId: 'S-AFR-SAM-10', visitor: 'Léa', places: 2, createdAt: '2026-11-28T13:20:00Z' },
  { row: 'L17', id: 'R-0609', slotId: 'S-AFR-SAM-10', visitor: 'Vatma', places: null, createdAt: '2026-11-29T17:42:00Z' },
  { row: 'L18', id: 'R-0610', slotId: 'S-AFR-SAM-10', visitor: 'Club science FST', places: 6, createdAt: '2026-11-30T08:30:00Z' },
  { row: 'L19', id: 'R-0615', slotId: 'S-AFR-SAM-10', visitor: 'Nathan', places: 2, createdAt: '2026-12-01T19:05:00Z' },
  { row: 'L20', id: 'R-0618', slotId: 'S-AFR-SAM-10', visitor: 'Zeinebou', places: 4, createdAt: '2026-12-02T10:10:00Z' },

  // Afrique invente, dimanche 16:00 — capacité 30 (propre)
  { row: 'L21', id: 'R-0702', slotId: 'S-AFR-DIM-16', visitor: 'Mohamed Lemine', places: 2, createdAt: '2026-11-30T11:00:00Z' },
  { row: 'L22', id: 'R-0705', slotId: 'S-AFR-DIM-16', visitor: 'Inès', places: 2, createdAt: '2026-12-01T14:14:00Z' },

  // Curiosités, samedi 17:00 — capacité 20 (propre)
  { row: 'L23', id: 'R-0801', slotId: 'S-CUR-SAM-17', visitor: 'Famille Diallo', places: 5, createdAt: '2026-11-30T09:00:00Z' },
  { row: 'L24', id: 'R-0803', slotId: 'S-CUR-SAM-17', visitor: 'Jules', places: 1, createdAt: '2026-12-02T16:40:00Z' },
];
