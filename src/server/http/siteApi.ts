import type { PublicBooking, SiteState } from '@/lib/api-types';
import { getStore } from '../store/index';
import { createBooking, DomainError } from '../domain/booking';
import { maskName } from '../security/sanitize';
import { allowedHostnames, clientIp } from './mcpHttp';

/**
 * API du site (même origine) : GET l'état partagé, POST réserver / réinitialiser.
 * C'est elle qui rend visibles sur le site les actions faites via MCP (et inversement).
 * Elle ne renvoie jamais un prénom en clair : « O••• ».
 */
const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra } });

export async function handleSiteRequest(request: Request): Promise<Response> {
  const store = getStore();
  const url = new URL(request.url);
  const ip = clientIp(request);

  if (request.method === 'GET') {
    const since = Math.max(0, Number(url.searchParams.get('since') ?? 0) || 0);
    try {
      const s = await store.state(since);
      const all = since > 0 ? await store.state(0) : s;
      const lastAuditId = all.audit.at(-1)?.id ?? 0;
      const body: SiteState = {
        store: store.kind,
        bookings: s.bookings.map((b): PublicBooking => ({ ref: b.ref, slotId: b.slotId, visitor: maskName(b.visitor), places: b.places, source: b.source, createdAt: b.createdAt })),
        audit: s.audit,
        lastAuditId,
        now: new Date().toISOString(),
      };
      return json(200, body);
    } catch (e) {
      console.error('[site] state', e);
      return json(503, { error: 'Stockage indisponible.' });
    }
  }

  if (request.method !== 'POST') return json(405, { error: 'Méthode non autorisée.' }, { Allow: 'GET, POST' });

  // Écritures : uniquement depuis le site lui-même (protection CSRF simple)
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (!allowedHostnames().includes(new URL(origin).hostname)) return json(403, { error: 'Origine refusée.' });
    } catch {
      return json(403, { error: 'Origine refusée.' });
    }
  }
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return json(415, { error: 'JSON attendu.' });
  const raw = await request.text();
  if (raw.length > 2000) return json(413, { error: 'Requête trop grande.' });
  let body: { action?: unknown; slotId?: unknown; visitor?: unknown; places?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'JSON invalide.' });
  }

  const t0 = Date.now();
  if (body.action === 'book') {
    const rl = await store.hit(`site-book:${ip}`, 8, 60);
    if (!rl.allowed) return json(429, { error: `Trop de réservations, réessayez dans ${rl.resetIn} s.` }, { 'Retry-After': String(rl.resetIn) });
    if (typeof body.slotId !== 'string' || typeof body.visitor !== 'string' || typeof body.places !== 'number') return json(400, { error: 'Champs attendus : slotId, visitor, places.' });
    try {
      const b = await createBooking(store, { slotId: body.slotId, visitor: body.visitor, places: body.places, source: 'site' });
      await store.audit({ channel: 'site', tool: 'formulaire_reservation', actor: 'visiteur du site', args: `${b.slot.id} ×${b.places} pour ${maskName(b.visitor)}`, status: 'ok', summary: `${b.ref} enregistrée`, durationMs: Date.now() - t0 });
      return json(200, { ok: true, ref: b.ref, visitor: b.visitor, places: b.places });
    } catch (e) {
      if (e instanceof DomainError) return json(e.code === 'not_found' ? 404 : 409, { ok: false, error: e.message });
      console.error('[site] book', e);
      return json(503, { ok: false, error: 'Stockage indisponible.' });
    }
  }

  if (body.action === 'reset') {
    const rl = await store.hit(`site-reset:${ip}`, 4, 60);
    if (!rl.allowed) return json(429, { error: 'Patientez avant de réinitialiser à nouveau.' }, { 'Retry-After': String(rl.resetIn) });
    await store.reset();
    await store.audit({ channel: 'system', tool: 'reinitialiser_demo', actor: 'visiteur du site', args: '', status: 'ok', summary: 'Données de démo restaurées', durationMs: Date.now() - t0 });
    return json(200, { ok: true });
  }

  return json(400, { error: 'Action inconnue (book ou reset).' });
}
