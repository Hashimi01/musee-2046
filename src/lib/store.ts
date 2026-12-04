import { useSyncExternalStore } from 'react';
import type { Reservation } from './detective';
import type { AuditEntry, PublicBooking, SiteState } from './api-types';
import type { Decision } from './slots-logic';

export {
  allSlots,
  reservationsForSlot,
  slotView,
  MAX_PLACES_PER_BOOKING,
  type Decision,
  type DecisionStatus,
  type SlotView,
  type TrustStatus,
} from './slots-logic';

export type Lang = 'fr' | 'en' | 'ar';

export interface Settings {
  textScale: 1 | 1.15 | 1.3;
  contrast: boolean;
  reduceMotion: boolean;
  lang: Lang;
  theme: 'auto' | 'light' | 'dark';
}

/** live = données partagées avec le serveur (et donc avec le serveur MCP) ; offline = repli local. */
export type SyncStatus = 'connecting' | 'live' | 'offline';

interface Persisted {
  localBookings: Reservation[];
  decisions: Decision[];
  settings: Settings;
}

interface State {
  /** réservations utilisées par les pages : celles du serveur si connecté, sinon le repli local */
  bookings: Reservation[];
  decisions: Decision[];
  settings: Settings;
  audit: AuditEntry[];
  sync: SyncStatus;
  /** horodatage de la dernière réservation arrivée par le serveur MCP (pour l'animation) */
  lastMcpBookingAt: number;
}

const KEY = 'musee-2046:v1';
const defaultSettings: Settings = { textScale: 1, contrast: false, reduceMotion: false, lang: 'fr', theme: 'auto' };

function safeLoad(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        localBookings: Array.isArray(p.bookings) ? p.bookings : [],
        decisions: Array.isArray(p.decisions) ? p.decisions : [],
        settings: { ...defaultSettings, ...(p.settings ?? {}) },
      };
    }
  } catch {
    /* stockage indisponible : on reste en mémoire */
  }
  return { localBookings: [], decisions: [], settings: defaultSettings };
}

const initial: Persisted = typeof window === 'undefined' ? { localBookings: [], decisions: [], settings: defaultSettings } : safeLoad();
let localBookings = initial.localBookings;
let serverBookings: Reservation[] | null = null;
let state: State = {
  bookings: localBookings,
  decisions: initial.decisions,
  settings: initial.settings,
  audit: [],
  sync: 'connecting',
  lastMcpBookingAt: 0,
};
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ bookings: localBookings, decisions: state.decisions, settings: state.settings }));
  } catch {
    /* ignore */
  }
}

function set(next: Partial<State>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  listeners.forEach((l) => l());
}

export function useStore(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    // Port fix (Next SSR): the server snapshot never includes this browser's localStorage, so hydration matches;
    // React then re-renders with the real state (decisions, local bookings).
    () => serverState,
  );
}
const serverState: State = { bookings: [], decisions: [], settings: defaultSettings, audit: [], sync: 'connecting', lastMcpBookingAt: 0 };

const toReservation = (b: PublicBooking): Reservation => ({
  row: b.ref,
  id: b.ref,
  slotId: b.slotId,
  visitor: b.visitor,
  places: b.places,
  createdAt: b.createdAt,
});

/* ───────── Synchronisation avec le serveur ───────── */

const API = '/api/site';
let lastAuditId = 0;
let pollMs = 3000;
let paused = false;
let timer: number | undefined;
let inflight = false;
let apiMissing = false;
let started = false;

async function pull() {
  if (inflight) return;
  inflight = true;
  try {
    const res = await fetch(`${API}?since=${lastAuditId}`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    // Port fix (Musée 2046): no /api/site on this deployment → local mode, and stop polling (no request every 3 s for nothing).
    if (res.status === 404) apiMissing = true;
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as SiteState;
    const incoming = data.bookings.map(toReservation);
    let audit = state.audit;
    if (data.lastAuditId < lastAuditId) audit = []; // la démo a été réinitialisée côté serveur
    if (data.audit.length) {
      const known = new Set(audit.map((a) => a.id));
      audit = [...audit, ...data.audit.filter((a) => !known.has(a.id))].sort((a, b) => a.id - b.id).slice(-80);
    }
    const prevRefs = new Set((serverBookings ?? []).map((b) => b.id));
    const newMcp = serverBookings !== null && data.bookings.some((b) => b.source === 'mcp' && !prevRefs.has(b.ref));
    if (data.lastAuditId !== lastAuditId) markActive(); // something changed on the server: back to 3 s
    lastAuditId = data.lastAuditId;
    serverBookings = incoming;
    set({ bookings: incoming, audit, sync: 'live', ...(newMcp ? { lastMcpBookingAt: Date.now() } : {}) }, false);
  } catch {
    if (state.sync !== 'offline') set({ sync: 'offline', bookings: localBookings }, false);
    serverBookings = null;
  } finally {
    inflight = false;
  }
}

// GreenSkill (measured on 305d935: an idle open /reservations made 20 requests a minute): 3 s while something
// happens (30 s after the page opens, after a change from the server, or after the visitor's own action),
// then 15 s while nothing changes. The Concierge page keeps its 1.2 s live mode (setLivePolling).
const ACTIVE_MS = 30_000;
const IDLE_POLL_MS = 15_000;
let lastActivity = 0;
const markActive = () => { lastActivity = Date.now(); };
const nextDelay = () => (pollMs < 3000 || Date.now() - lastActivity < ACTIVE_MS ? pollMs : IDLE_POLL_MS);

function schedule() {
  window.clearTimeout(timer);
  if (apiMissing) return;
  timer = window.setTimeout(async () => {
    if (document.visibilityState === 'visible' && !paused) await pull();
    schedule();
  }, nextDelay());
}

/** Port fix: several pages call startSync(); only the first call starts the loop and the listener. */
export function startSync() {
  if (typeof window === 'undefined' || started) return;
  started = true;
  markActive();
  void pull();
  schedule();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !paused && !apiMissing) { markActive(); void pull(); schedule(); }
  });
}

/** La page Concierge IA demande un rafraîchissement plus rapide pour le journal en direct. */
export function setLivePolling(fast: boolean) {
  pollMs = fast ? 1200 : 3000;
  if (typeof window !== 'undefined') schedule();
}

/** Le guide hors ligne n'a pas besoin des places en direct : il suspend la synchronisation (zéro requête réseau). */
export function pauseSync(p: boolean) {
  paused = p;
  if (!p && typeof window !== 'undefined') void pull();
}

export const refreshNow = () => pull();

export type BookResult = { ok: true; reservation: Reservation; live: boolean } | { ok: false; error: string };

export const actions = {
  async addBooking(slotId: string, visitor: string, places: number): Promise<BookResult> {
    markActive();
    if (state.sync !== 'offline') {
      try {
        const res = await fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'book', slotId, visitor, places }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          await pull();
          return { ok: true, live: true, reservation: { row: data.ref, id: data.ref, slotId, visitor: data.visitor, places, createdAt: new Date().toISOString() } };
        }
        if (res.status < 500) return { ok: false, error: data.error ?? 'Réservation refusée.' };
      } catch {
        /* réseau indisponible : repli local ci-dessous */
      }
    }
    const n = localBookings.length + 1;
    const r: Reservation = {
      row: `V${String(n).padStart(2, '0')}`,
      id: `R-${9500 + n}`,
      slotId,
      visitor: visitor.trim() || 'Visiteur',
      places,
      createdAt: new Date().toISOString(),
    };
    localBookings = [...localBookings, r];
    set({ bookings: serverBookings ?? localBookings });
    return { ok: true, live: false, reservation: r };
  },
  decide(d: Omit<Decision, 'id' | 'at'>) {
    markActive();
    const decision: Decision = { ...d, id: `D-${String(state.decisions.length + 1).padStart(3, '0')}`, at: new Date().toISOString() };
    set({ decisions: [...state.decisions, decision] });
    return decision;
  },
  /** Remet la démo à zéro : décisions locales + données partagées du serveur. */
  resetDemo() {
    markActive();
    localBookings = [];
    set({ decisions: [], bookings: serverBookings ? [] : [], audit: [] });
    void fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reset' }) })
      .then(() => {
        lastAuditId = 0;
        return pull();
      })
      .catch(() => undefined);
  },
  setSettings(s: Partial<Settings>) {
    set({ settings: { ...state.settings, ...s } });
  },
};
