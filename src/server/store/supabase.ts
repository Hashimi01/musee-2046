import type { AuditEntry } from '@/lib/api-types';
import type { AuditInput, BookOutcome, ConsumeOutcome, HitOutcome, Store, StoredBooking } from './types';

/**
 * Stockage de production : Postgres (Supabase, offre gratuite).
 * On n'appelle que des fonctions SQL `musee_*` (SECURITY DEFINER) : les tables ont le RLS
 * activé sans aucune politique, la clé utilisée ne peut donc rien lire ni écrire directement.
 * La clé Supabase publishable n'étant pas un secret, chaque fonction exige aussi l'en-tête
 * `x-musee-secret` (MUSEE_DB_SECRET, côté serveur uniquement) : sans lui, appeler les fonctions
 * directement avec la clé publique est refusé.
 */
export class SupabaseStore implements Store {
  readonly kind = 'supabase' as const;
  /** `secret` : secret serveur exigé par les fonctions SQL (en-tête x-musee-secret), en plus de la clé. */
  constructor(private url: string, private key: string, private secret = '') {}

  private async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${this.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: this.key, Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json', 'x-musee-secret': this.secret },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Stockage indisponible (${fn}: HTTP ${res.status})`);
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  async state(since: number) {
    const r = await this.rpc<{ bookings: Array<{ ref: string; slot_id: string; visitor: string; places: number; source: 'site' | 'mcp'; created_at: string }>; audit: AuditEntry[] }>(
      'musee_state',
      { p_since: since },
    );
    return {
      bookings: r.bookings.map((b): StoredBooking => ({ ref: b.ref, slotId: b.slot_id, visitor: b.visitor, places: b.places, source: b.source, createdAt: b.created_at })),
      audit: r.audit.map((a) => ({ ...a, id: Number(a.id) })),
    };
  }

  async book(i: { slotId: string; visitor: string; places: number; source: 'site' | 'mcp'; limit: number; idempotencyKey?: string }): Promise<BookOutcome> {
    return this.rpc('musee_book', { p_slot: i.slotId, p_visitor: i.visitor, p_places: i.places, p_source: i.source, p_limit: i.limit, p_idem: i.idempotencyKey ?? null });
  }

  async cancel(ref: string) {
    const r = await this.rpc<{ ok: boolean; ref?: string; slot_id?: string; places?: number }>('musee_cancel', { p_ref: ref });
    return r.ok ? { ok: true as const, ref: r.ref!, slotId: r.slot_id!, places: r.places! } : { ok: false as const };
  }

  async getBooking(ref: string) {
    const r = await this.rpc<{ ref: string; slot_id: string; visitor: string; places: number; source: 'site' | 'mcp'; created_at: string; cancelled_at: string | null } | null>('musee_get_booking', { p_ref: ref });
    if (!r) return null;
    return { ref: r.ref, slotId: r.slot_id, visitor: r.visitor, places: r.places, source: r.source, createdAt: r.created_at, cancelled: !!r.cancelled_at };
  }

  async audit(e: AuditInput) {
    await this.rpc('musee_audit_add', { p_channel: e.channel, p_tool: e.tool, p_actor: e.actor, p_args: e.args, p_status: e.status, p_summary: e.summary, p_ms: Math.round(e.durationMs) });
  }

  async pendingCreate(hash: string, action: string, params: Record<string, unknown>, ttl: number) {
    await this.rpc('musee_pending_create', { p_hash: hash, p_action: action, p_params: params, p_ttl_seconds: ttl });
  }

  async pendingConsume(hash: string, action: string): Promise<ConsumeOutcome> {
    return this.rpc('musee_pending_consume', { p_hash: hash, p_action: action });
  }

  async hit(bucket: string, limit: number, windowSeconds: number): Promise<HitOutcome> {
    const r = await this.rpc<{ allowed: boolean; count: number; reset_in: number }>('musee_hit', { p_bucket: bucket, p_limit: limit, p_window_seconds: windowSeconds });
    return { allowed: r.allowed, count: r.count, resetIn: r.reset_in };
  }

  async reset() {
    await this.rpc('musee_reset', {});
  }
}
