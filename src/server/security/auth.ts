import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Authentification par clé (Bearer). Deux portées simples :
 *  - read : outils de lecture ;
 *  - book : lecture + actions (réserver, annuler).
 * Les clés de démo sont publiques et ne donnent accès qu'aux données de démonstration.
 * Elles sont lues dans l'environnement ; les valeurs par défaut ne servent qu'en local.
 * Les deux clés de démo publiques marchent partout (le jury doit pouvoir réserver) ; elles ne touchent que les
 * créneaux de démonstration, avec limites de débit et remise à zéro automatique. MCP_DEMO_BOOKING=0 coupe la
 * clé de réservation (lecture seule). Le mode stdio est en lecture par défaut.
 */
export type Scope = 'read' | 'book';

export interface Principal {
  label: string; // ce qui apparaît dans le journal, jamais la clé elle-même
  scopes: Scope[];
}

export const DEFAULT_DEMO_READER_KEY = 'demo_lecteur_2046';
export const DEFAULT_DEMO_BOOKER_KEY = 'demo_reserve_2046';

const sha = (s: string) => createHash('sha256').update(s).digest();

function keyTable(env = process.env): Array<{ hash: Buffer; principal: Principal }> {
  const reader = env.MCP_DEMO_READER_KEY ?? DEFAULT_DEMO_READER_KEY;
  const bookingOn = env.MCP_DEMO_BOOKING !== '0';
  const booker = bookingOn ? (env.MCP_DEMO_BOOKER_KEY ?? DEFAULT_DEMO_BOOKER_KEY) : undefined;
  const rows: Array<{ hash: Buffer; principal: Principal }> = [];
  if (reader) rows.push({ hash: sha(reader), principal: { label: 'clé démo lecteur', scopes: ['read'] } });
  if (booker) rows.push({ hash: sha(booker), principal: { label: 'clé démo réservation', scopes: ['read', 'book'] } });
  // clé privée optionnelle (jamais publiée), même portée que la clé de réservation
  if (env.MCP_API_KEY) rows.push({ hash: sha(env.MCP_API_KEY), principal: { label: 'clé privée', scopes: ['read', 'book'] } });
  return rows;
}

/** Extrait la clé de `Authorization: Bearer …` ou `X-API-Key`. Jamais depuis l'URL. */
export function extractKey(headers: Headers): string | undefined {
  const auth = headers.get('authorization');
  if (auth) {
    const m = /^Bearer\s+(.+)$/i.exec(auth.trim());
    if (m) return m[1].trim();
  }
  return headers.get('x-api-key')?.trim() || undefined;
}

/** Comparaison à temps constant (sur les empreintes, de même longueur). */
export function authenticate(key: string | undefined, env = process.env): Principal | null {
  if (!key || key.length > 200) return null;
  const h = sha(key);
  let found: Principal | null = null;
  for (const row of keyTable(env)) {
    if (timingSafeEqual(h, row.hash)) found = row.principal;
  }
  return found;
}

/** Utilisé par le mode stdio (processus local, lancé par l'utilisateur lui-même). */
export function stdioPrincipal(env = process.env): Principal {
  return env.MCP_STDIO_SCOPE === 'book'
    ? { label: 'stdio local', scopes: ['read', 'book'] }
    : { label: 'stdio local (lecture)', scopes: ['read'] };
}
