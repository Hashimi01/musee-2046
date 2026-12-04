import { createHash, randomBytes } from 'node:crypto';
import type { Store } from '../store/types';

/**
 * Jetons de confirmation pour les actions sensibles.
 * - générés côté serveur (128 bits aléatoires), seule leur empreinte SHA-256 est stockée ;
 * - courte durée de vie (5 minutes), usage unique (consommation atomique en base) ;
 * - liés aux paramètres exacts : un jeton émis pour « 2 places pour Omar » ne peut pas
 *   servir à réserver 6 places pour quelqu'un d'autre.
 */
export const CONFIRMATION_TTL_SECONDS = 300;
export const TOKEN_PATTERN = /^conf_[A-Za-z0-9_-]{22}$/;

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

const canonical = (p: Record<string, unknown>) =>
  JSON.stringify(Object.keys(p).sort().reduce<Record<string, unknown>>((o, k) => ((o[k] = p[k]), o), {}));

export async function issueToken(store: Store, action: string, params: Record<string, unknown>, ttl = CONFIRMATION_TTL_SECONDS) {
  const token = `conf_${randomBytes(16).toString('base64url')}`;
  await store.pendingCreate(hashToken(token), action, JSON.parse(canonical(params)), ttl);
  return { token, expiresInSeconds: ttl };
}

export type RedeemResult =
  | { ok: true; tokenHash: string }
  | { ok: false; reason: 'malformed' | 'unknown' | 'used' | 'expired' | 'mismatch' };

/** Consomme le jeton puis vérifie qu'il correspond exactement aux paramètres demandés. */
export async function redeemToken(store: Store, token: string, action: string, params: Record<string, unknown>): Promise<RedeemResult> {
  if (!TOKEN_PATTERN.test(token)) return { ok: false, reason: 'malformed' };
  const tokenHash = hashToken(token);
  const r = await store.pendingConsume(tokenHash, action);
  if (r.status !== 'ok') return { ok: false, reason: r.status };
  if (canonical(r.params) !== canonical(params)) return { ok: false, reason: 'mismatch' };
  return { ok: true, tokenHash };
}
