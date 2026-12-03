// Small in-memory limiter per client: protects the API key's budget.
// Per server instance only (good enough for a one-night demo; documented as a limit).

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const hits = new Map<string, number[]>();

export function allow(clientId: string, now = Date.now()): boolean {
  const recent = (hits.get(clientId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(clientId, recent);
    return false;
  }
  recent.push(now);
  hits.set(clientId, recent);
  if (hits.size > 5_000) hits.clear();
  return true;
}
