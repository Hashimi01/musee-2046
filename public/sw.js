/* Service worker du Musée 2046 : généré par scripts/build-kb.ts (npm run build:kb) → public/sw.js. Ne pas éditer public/sw.js.
 * Porté de vallomar/scripts/sw-template.js, mêmes règles :
 * - précache : la page de l'assistant, sa base de connaissances, et les fichiers Next qu'elle charge
 *   (lus dans le HTML et le CSS de /assistant au moment de l'installation : Next n'a pas de liste fixe comme Vite)
 * - navigations : réseau d'abord (3 s max), sinon la page gardée en cache → le site s'ouvre hors ligne
 * - autres fichiers du site : cache d'abord pour le précache, sinon « stale-while-revalidate »
 * - JAMAIS en cache (réseau seul) : /api/*, /voix/* (MP3 lus à la demande, requêtes Range 206), /mcp, /ia, le contrôle Data Detective (/verifier, /reservations/…/verifier)
 * Aucune question posée à l'assistant ne passe par ici : il calcule tout dans la page. */
const VERSION = '6ff15dd463bd';
const SHELL = ['/assistant', '/kb/index.json', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
const CACHE = `musee-${VERSION}`;
const RUNTIME = 'musee-runtime';
const META = '/__sw-precache-list';

const NETWORK_ONLY = [/^\/api\//, /^\/voix\//, /^\/mcp(\/|$)/, /^\/ia(\/|$)/, /^\/verifier(\/|$)/, /^\/reservations\/[^/]+\/verifier/, /^\/sw\.js$/];

/** Les fichiers /_next/static que charge une page (scripts, CSS, polices citées dans le CSS). */
async function assetsOf(html) {
  const urls = new Set([...html.matchAll(/["'(](\/_next\/static\/[^"')\s]+)/g)].map((m) => m[1].replace(/\\u0026/g, '&')));
  for (const css of [...urls].filter((u) => u.endsWith('.css'))) {
    try {
      const text = await (await fetch(css, { cache: 'reload' })).text();
      for (const m of text.matchAll(/url\((\/_next\/static\/[^)\s"']+)\)/g)) urls.add(m[1]);
    } catch {}
  }
  return [...urls];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      await c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
      const page = await c.match('/assistant');
      const assets = page ? await assetsOf(await page.clone().text()) : [];
      await c.addAll(assets.map((u) => new Request(u, { cache: 'reload' })));
      const list = [...SHELL, ...assets];
      let bytes = 0;
      for (const u of list) {
        const r = await c.match(u);
        if (r) bytes += (await r.clone().arrayBuffer()).byteLength;
      }
      await c.put(META, new Response(JSON.stringify({ list, bytes }), { headers: { 'content-type': 'application/json' } }));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('musee-') && k !== CACHE && k !== RUNTIME) await caches.delete(k);
      await self.clients.claim();
      const st = await status();
      for (const c of await self.clients.matchAll()) c.postMessage(st);
    })(),
  );
});

async function status() {
  const c = await caches.open(CACHE);
  const meta = await c.match(META);
  const { list = SHELL, bytes = 0 } = meta ? await meta.json() : {};
  let have = 0;
  for (const u of list) if (await c.match(u)) have++;
  return { type: 'status', version: VERSION, ready: !!meta && have === list.length, bytes, files: list.length };
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'status') event.waitUntil(status().then((s) => event.source?.postMessage(s)));
});

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NETWORK_ONLY.some((re) => re.test(url.pathname))) return; // réseau seul, comportement normal du navigateur

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await Promise.race([fetch(req), timeout(3000)]);
          // Une page vue en ligne reste lisible hors ligne ; /assistant garde sa place dans le précache.
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            event.waitUntil(caches.open(url.pathname === '/assistant' ? CACHE : RUNTIME).then((c) => c.put(url.pathname, copy)));
          }
          return res;
        } catch {
          const page = (await caches.match(url.pathname, { cacheName: CACHE })) ?? (await caches.match(url.pathname, { cacheName: RUNTIME }));
          return page ?? (await caches.match('/assistant', { cacheName: CACHE })) ?? Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const pre = await caches.match(url.pathname + url.search, { cacheName: CACHE });
      if (pre) return pre;
      const runtime = await caches.open(RUNTIME);
      const cached = await runtime.match(req);
      const network = fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') void runtime.put(req, res.clone());
          return res;
        })
        .catch(() => cached ?? Response.error());
      if (cached) {
        event.waitUntil(network.then(() => undefined));
        return cached;
      }
      return network;
    })(),
  );
});
