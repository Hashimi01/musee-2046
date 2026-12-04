// Ported from vallomar/src/data/tours.ts: same API (tours, tourById, Tour, TourStep), but the tours are OURS,
// built from src/data/exhibits.json by the adapter src/lib/legacy.ts (le-chemin + salle-<room>).
// vallomar's own tours pointed at exhibits this museum does not have; they stay in the vallomar repository.
import { tours, getTourById } from '../lib/legacy';

export type { Tour, TourStep } from '../lib/legacy';
export { tours };
export const tourById = getTourById;
