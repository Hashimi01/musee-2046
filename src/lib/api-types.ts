/** Types échangés entre le site et l'API (/api/site). Partagés par le navigateur et le serveur. */

export type AuditStatus = 'ok' | 'preview' | 'error' | 'denied' | 'limited';
export type AuditChannel = 'mcp' | 'site' | 'system';

export interface AuditEntry {
  id: number;
  at: string;
  channel: AuditChannel;
  tool: string;
  actor: string;
  args: string;
  status: AuditStatus;
  summary: string;
  duration_ms: number;
}

/** Réservation telle que l'API publique la renvoie : prénom masqué, jamais d'autre donnée personnelle. */
export interface PublicBooking {
  ref: string;
  slotId: string;
  visitor: string; // masqué : « O••• »
  places: number;
  source: 'site' | 'mcp';
  createdAt: string;
}

export interface SiteState {
  store: 'supabase' | 'file' | 'memory';
  bookings: PublicBooking[];
  audit: AuditEntry[];
  lastAuditId: number;
  now: string;
}
