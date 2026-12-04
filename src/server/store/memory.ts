import type { AuditEntry } from '@/lib/api-types';
import type { AuditInput, BookOutcome, ConsumeOutcome, HitOutcome, Store, StoredBooking } from './types';

interface Row extends StoredBooking {
  id: number;
  idempotencyKey?: string;
  cancelledAt?: string;
}

export interface MemoryData {
  bookings: Row[];
  audit: AuditEntry[];
  pending: Record<string, { action: string; params: Record<string, unknown>; expiresAt: number; usedAt?: number }>;
  hits: Record<string, number>;
  seq: { booking: number; audit: number };
}

export const emptyData = (): MemoryData => ({ bookings: [], audit: [], pending: {}, hits: {}, seq: { booking: 0, audit: 0 } });

/** Après 30 minutes sans activité, la démo revient à l'état d'origine (même règle qu'en production). */
export const AUTO_RESET_MS = 30 * 60 * 1000;

/**
 * Stockage en mémoire. Node exécute chaque opération sans interruption (pas d'await
 * au milieu d'une écriture), ce qui rend la vérification de capacité atomique ici.
 */
export class MemoryStore implements Store {
  readonly kind: 'memory' | 'file' = 'memory';
  protected data: MemoryData = emptyData();
  constructor(protected now: () => number = () => Date.now()) {}

  /** Points d'extension pour le stockage fichier. */
  protected load() {}
  protected save() {}

  private autoReset() {
    const last = this.data.audit.at(-1);
    if (last && this.now() - Date.parse(last.at) > AUTO_RESET_MS) {
      this.data = { ...emptyData(), seq: this.data.seq };
    }
  }

  async state(since: number) {
    this.load();
    this.autoReset();
    this.save();
    const bookings = this.data.bookings.filter((b) => !b.cancelledAt).map(({ ref, slotId, visitor, places, source, createdAt }) => ({ ref, slotId, visitor, places, source, createdAt }));
    const audit = this.data.audit.filter((a) => a.id > since).slice(-60);
    return { bookings, audit };
  }

  async book(input: { slotId: string; visitor: string; places: number; source: 'site' | 'mcp'; limit: number; idempotencyKey?: string }): Promise<BookOutcome> {
    this.load();
    if (input.idempotencyKey) {
      const existing = this.data.bookings.find((b) => b.idempotencyKey === input.idempotencyKey);
      if (existing) return { ok: true, duplicate: true, ref: existing.ref, places: existing.places };
    }
    const used = this.data.bookings.filter((b) => b.slotId === input.slotId && !b.cancelledAt).reduce((s, b) => s + b.places, 0);
    if (used + input.places > input.limit) return { ok: false, error: 'full', remaining: Math.max(input.limit - used, 0) };
    const id = ++this.data.seq.booking;
    const row: Row = {
      id,
      ref: `R-${9000 + id}`,
      slotId: input.slotId,
      visitor: input.visitor,
      places: input.places,
      source: input.source,
      createdAt: new Date(this.now()).toISOString(),
      idempotencyKey: input.idempotencyKey,
    };
    this.data.bookings.push(row);
    this.save();
    return { ok: true, duplicate: false, ref: row.ref, places: row.places, remaining: input.limit - used - input.places };
  }

  async cancel(ref: string) {
    this.load();
    const b = this.data.bookings.find((x) => x.ref === ref && x.source === 'mcp' && !x.cancelledAt);
    if (!b) return { ok: false as const };
    b.cancelledAt = new Date(this.now()).toISOString();
    this.save();
    return { ok: true as const, ref: b.ref, slotId: b.slotId, places: b.places };
  }

  async getBooking(ref: string) {
    this.load();
    const b = this.data.bookings.find((x) => x.ref === ref);
    if (!b) return null;
    return { ref: b.ref, slotId: b.slotId, visitor: b.visitor, places: b.places, source: b.source, createdAt: b.createdAt, cancelled: !!b.cancelledAt };
  }

  async audit(e: AuditInput) {
    this.load();
    this.data.audit.push({
      id: ++this.data.seq.audit,
      at: new Date(this.now()).toISOString(),
      channel: e.channel,
      tool: e.tool.slice(0, 60),
      actor: e.actor.slice(0, 60),
      args: e.args.slice(0, 300),
      status: e.status,
      summary: e.summary.slice(0, 300),
      duration_ms: Math.max(0, Math.round(e.durationMs)),
    });
    if (this.data.audit.length > 500) this.data.audit = this.data.audit.slice(-500);
    this.save();
  }

  async pendingCreate(hash: string, action: string, params: Record<string, unknown>, ttlSeconds: number) {
    this.load();
    this.data.pending[hash] = { action, params, expiresAt: this.now() + ttlSeconds * 1000 };
    this.save();
  }

  async pendingConsume(hash: string, action: string): Promise<ConsumeOutcome> {
    this.load();
    const p = this.data.pending[hash];
    if (!p || p.action !== action) return { status: 'unknown' };
    if (p.usedAt) return { status: 'used' };
    if (p.expiresAt <= this.now()) return { status: 'expired' };
    p.usedAt = this.now();
    this.save();
    return { status: 'ok', params: p.params };
  }

  async hit(bucket: string, limit: number, windowSeconds: number): Promise<HitOutcome> {
    this.load();
    const windowStart = Math.floor(this.now() / 1000 / windowSeconds) * windowSeconds;
    const key = `${bucket}|${windowStart}`;
    const count = (this.data.hits[key] ?? 0) + 1;
    this.data.hits[key] = count;
    for (const k of Object.keys(this.data.hits)) {
      if (Number(k.split('|').pop()) < windowStart - 3600) delete this.data.hits[k];
    }
    this.save();
    return { allowed: count <= limit, count, resetIn: windowStart + windowSeconds - Math.floor(this.now() / 1000) };
  }

  async reset() {
    this.load();
    this.data = { ...emptyData(), hits: this.data.hits, seq: this.data.seq };
    this.save();
  }
}
