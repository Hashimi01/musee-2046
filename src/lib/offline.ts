/**
 * État réseau et hors ligne, partagé par le guide, le bouton flottant et la page Réservations.
 * - online : navigator.onLine (+ événements online/offline)
 * - offlineReady : le service worker a fini de mettre en cache le site (« Prêt hors ligne »)
 */
import { useSyncExternalStore } from 'react';

interface OfflineState {
  online: boolean;
  offlineReady: boolean;
  swVersion: string;
  precacheBytes: number;
}

let state: OfflineState = {
  // Port fix (Next SSR): Node 21+ has a global `navigator` without onLine, so test for a browser window.
  online: typeof window === 'undefined' ? true : navigator.onLine !== false,
  offlineReady: false,
  swVersion: '',
  precacheBytes: 0,
};
const SERVER_STATE: OfflineState = { online: true, offlineReady: false, swVersion: '', precacheBytes: 0 };
const subs = new Set<() => void>();
const set = (p: Partial<OfflineState>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};

export function useOffline(): OfflineState {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
    () => SERVER_STATE, // the server always renders «online»; the browser's real status follows after hydration
  );
}

function askStatus(sw: ServiceWorker | null | undefined) {
  sw?.postMessage({ type: 'status' });
}

/** Enregistre le service worker (production uniquement) et écoute l'état réseau. */
let listening = false;
/** Port (Musée 2046): network status alone, without the service worker (the Réserver pages only need `online`). */
export function startNetworkStatus() {
  if (typeof window === 'undefined' || listening) return;
  listening = true;
  set({ online: navigator.onLine });
  window.addEventListener('online', () => set({ online: true }));
  window.addEventListener('offline', () => set({ online: false }));
}

export function startOffline() {
  if (typeof window === 'undefined') return;
  startNetworkStatus();
  // Port: Vite's import.meta.env.PROD → Next's NODE_ENV
  if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;
  navigator.serviceWorker.addEventListener('message', (ev) => {
    const d = ev.data;
    if (d?.type === 'status') set({ offlineReady: !!d.ready, swVersion: String(d.version ?? ''), precacheBytes: Number(d.bytes ?? 0) });
  });
  const register = () =>
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then(async (reg) => {
        await navigator.serviceWorker.ready;
        askStatus(navigator.serviceWorker.controller ?? reg.active);
        // nouvel état dès que le SW prend le contrôle de la page
        navigator.serviceWorker.addEventListener('controllerchange', () => askStatus(navigator.serviceWorker.controller));
      })
      .catch(() => undefined);
  if (document.readyState === 'complete') void register();
  else window.addEventListener('load', () => void register(), { once: true });
}

/** Redemande l'état au service worker (ex. en ouvrant la page du guide). */
export function refreshOfflineStatus() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) askStatus(navigator.serviceWorker.controller);
}
