import { resolve } from 'node:path';
import { FileStore } from './file';
import { MemoryStore } from './memory';
import { SupabaseStore } from './supabase';
import type { Store } from './types';

let current: Store | undefined;

/**
 * Choix du stockage, sans configuration compliquée :
 * - SUPABASE_URL + SUPABASE_KEY présents → base partagée (c'est le cas sur Vercel) ;
 * - MUSEE_STORE=memory → mémoire (tests) ;
 * - sinon → fichier local `.data/musee.json` (dev : site + serveur stdio partagent les données).
 */
export function getStore(): Store {
  if (current) return current;
  const { SUPABASE_URL, SUPABASE_KEY, MUSEE_DB_SECRET, MUSEE_STORE, MUSEE_DATA_FILE } = process.env;
  if (MUSEE_STORE === 'memory') current = new MemoryStore();
  else if (SUPABASE_URL && SUPABASE_KEY) current = new SupabaseStore(SUPABASE_URL, SUPABASE_KEY, MUSEE_DB_SECRET);
  else if (process.env.VERCEL) current = new MemoryStore(); // pas de disque inscriptible sur Vercel
  else current = new FileStore(MUSEE_DATA_FILE ?? resolve(process.cwd(), '.data/musee.json'));
  return current;
}

/** Pour les tests : injecter un stockage précis. */
export function setStore(store: Store | undefined) {
  current = store;
}

export type { Store } from './types';
