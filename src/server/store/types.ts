import type { AuditChannel, AuditEntry, AuditStatus } from '@/lib/api-types';

/** Réservation stockée (nouvelle réservation, faite sur le site ou via MCP). */
export interface StoredBooking {
  ref: string;
  slotId: string;
  visitor: string;
  places: number;
  source: 'site' | 'mcp';
  createdAt: string;
}

export interface AuditInput {
  channel: AuditChannel;
  tool: string;
  actor: string;
  args: string;
  status: AuditStatus;
  summary: string;
  durationMs: number;
}

export type BookOutcome =
  | { ok: true; duplicate: boolean; ref: string; places: number; remaining?: number }
  | { ok: false; error: 'full'; remaining: number };

export type ConsumeOutcome =
  | { status: 'ok'; params: Record<string, unknown> }
  | { status: 'unknown' | 'used' | 'expired' };

export interface HitOutcome {
  allowed: boolean;
  count: number;
  resetIn: number;
}

/**
 * Le contrat de stockage. Trois implémentations, mêmes règles :
 * - supabase : production (Vercel), Postgres avec verrou par créneau ;
 * - file : développement local, un fichier JSON partagé entre le site et le serveur stdio ;
 * - memory : tests.
 */
export interface Store {
  readonly kind: 'supabase' | 'file' | 'memory';
  state(sinceAuditId: number): Promise<{ bookings: StoredBooking[]; audit: AuditEntry[] }>;
  /** Réserve de façon atomique : refuse si les places nouvelles dépassent `limit`. Idempotent sur `idempotencyKey`. */
  book(input: { slotId: string; visitor: string; places: number; source: 'site' | 'mcp'; limit: number; idempotencyKey?: string }): Promise<BookOutcome>;
  /** Annule une réservation faite via MCP (les autres sont refusées). */
  cancel(ref: string): Promise<{ ok: true; ref: string; slotId: string; places: number } | { ok: false }>;
  getBooking(ref: string): Promise<(StoredBooking & { cancelled: boolean }) | null>;
  audit(entry: AuditInput): Promise<void>;
  pendingCreate(tokenHash: string, action: string, params: Record<string, unknown>, ttlSeconds: number): Promise<void>;
  /** Consomme un jeton une seule fois, de façon atomique. */
  pendingConsume(tokenHash: string, action: string): Promise<ConsumeOutcome>;
  hit(bucket: string, limit: number, windowSeconds: number): Promise<HitOutcome>;
  reset(): Promise<void>;
}
