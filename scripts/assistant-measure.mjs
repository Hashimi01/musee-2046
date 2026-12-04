#!/usr/bin/env node
/**
 * Mesures de l'assistant hors ligne (défi Frugal AI). Résultats → docs/assistant/measurements.json et .md
 * Porté de vallomar/scripts/measure.mjs : mêmes conditions et mêmes mesures. Seuls changent le serveur
 * (next start au lieu de vite preview), le calcul des tailles (Next n'a pas de precache.json) et les chemins.
 *   npm run build && node scripts/assistant-measure.mjs
 *   Playwright n'est pas une dépendance du site : PLAYWRIGHT_MODULE=/chemin/vers/node_modules/playwright/index.mjs
 *
 *   npm run build && npm run measure                     (sert dist/ en local avec `vite preview`)
 *   BASE_URL=https://musee-reussites-2046.vercel.app npm run measure   (site déployé)
 *   CHROME_PATH=/usr/bin/google-chrome npm run measure  (Chrome installé au lieu du Chromium de Playwright)
 *
 * Conditions : Chromium headless, processeur ralenti 4× (CDP Emulation.setCPUThrottlingRate),
 * réseau « Slow 3G » (2 000 ms de latence, 400 kbit/s) pour le chargement à froid, puis réseau coupé.
 */
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cpus, totalmem, platform, release, arch } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? new URL(`file:///${process.env.PLAYWRIGHT_MODULE.replace(/\\/g, '/')}`).href : 'playwright');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL ?? 'http://localhost:4174';
const CPU_RATE = 4;
const SLOW_3G = { offline: false, latency: 2000, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 };
const cases = JSON.parse(readFileSync(join(root, 'test/assistant/guide-cases.json'), 'utf8'));
const heldOut = existsSync(join(root, 'test/assistant/guide-heldout.json')) ? JSON.parse(readFileSync(join(root, 'test/assistant/guide-heldout.json'), 'utf8')) : null;

const kb = (b) => Math.round((b / 1024) * 10) / 10;
const gz = (f) => gzipSync(readFileSync(f), { level: 9 }).length;
const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};
const r2 = (x) => Math.round(x * 100) / 100;

/* ───────── 1. tailles (fichiers réellement servis) ───────── */
const nextAssets = async (path) => [...new Set([...(await (await fetch(BASE + path)).text()).matchAll(/["'](\/_next\/static\/[^"']+\.(?:js|css))/g)].map((m) => m[1]))];
const gzUrl = async (u) => gzipSync(Buffer.from(await (await fetch(BASE + u)).arrayBuffer()), { level: 9 }).length;
async function sizes(swStatus) {
  // Code propre à l'assistant = JS chargé par /assistant et pas par une autre page du même groupe (/copilote).
  const mine = (await nextAssets('/assistant')).filter((u) => u.endsWith('.js'));
  const other = new Set(await nextAssets('/copilote'));
  const own = mine.filter((u) => !other.has(u));
  let assistantGz = 0;
  for (const u of own) assistantGz += await gzUrl(u);
  let siteGz = 0;
  for (const u of mine.filter((x) => other.has(x))) siteGz += await gzUrl(u);
  const kbFile = join(root, 'public/kb/index.json');
  return {
    assistantJsGzipKB: kb(assistantGz),
    assistantFiles: own.map((u) => u.split('/').pop()),
    siteEntryJsGzipKB: kb(siteGz),
    kbRawKB: kb(readFileSync(kbFile).length),
    kbGzipKB: kb(gz(kbFile)),
    precacheFiles: swStatus?.files ?? 0,
    precacheRawKB: kb(swStatus?.bytes ?? 0),
    precacheTransferKB: kb(swStatus?.bytes ?? 0),
    optionalModelMB: 0,
    optionalModelNote: 'Aucun modèle : 0 octet téléchargé.',
  };
}

/* ───────── 2. navigateur ───────── */
async function startPreview() {
  if (process.env.BASE_URL) return null;
  const p = spawn('npx', ['next', 'start', '-p', '4174'], { cwd: root, stdio: 'ignore', shell: true });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) return p;
    } catch {
      /* pas encore prêt */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('next start ne démarre pas');
}

async function cdpBytes(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  const state = { bytes: 0, requests: [] };
  const urls = new Map();
  cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url));
  cdp.on('Network.loadingFinished', (e) => {
    state.bytes += e.encodedDataLength;
    state.requests.push({ url: urls.get(e.requestId), bytes: e.encodedDataLength });
  });
  return { cdp, state };
}

async function askUi(page, q) {
  const n = await page.getByTestId('answer').count();
  await page.fill('#guide-q', q);
  await page.press('#guide-q', 'Enter');
  await page.getByTestId('answer').nth(n).waitFor();
}

async function main() {
  const server = await startPreview();
  const out = { generatedAt: new Date().toISOString(), base: BASE, conditions: {}, sizes: null, latency: {}, memory: {}, network: {}, quality: {} };
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--enable-precise-memory-info'],
  });
  out.conditions = {
    machine: `${cpus()[0]?.model ?? '?'} · ${cpus().length} cœurs logiques · ${kb(totalmem() / 1024)} Mo RAM`,
    os: `${platform()} ${release()} ${arch()}`,
    browser: `${browser.browserType().name()} ${browser.version()} (headless)`,
    node: process.version,
    cpuThrottling: `${CPU_RATE}×`,
    coldNetwork: 'Slow 3G (latence 2 000 ms, 400 kbit/s)',
    target: BASE,
  };

  /* A. chargement à froid en Slow 3G + CPU 4× */
  const ctx = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await ctx.newPage();
  const { cdp, state } = await cdpBytes(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE });
  await cdp.send('Network.emulateNetworkConditions', SLOW_3G);
  const t0 = Date.now();
  await page.goto(`${BASE}/assistant`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('#guide-q:not([disabled])', { timeout: 120_000 });
  const readyMs = Date.now() - t0;
  await askUi(page, cases.inScope[0].q);
  const firstAnswerMs = Date.now() - t0;
  const coldBytesToFirstAnswer = state.bytes;
  await page.getByTestId('offline-badge').filter({ hasText: /Mode hors ligne actif/ }).waitFor({ timeout: 180_000 });
  const offlineReadyMs = Date.now() - t0;
  const swStatus = await page.evaluate(() => new Promise((res) => { navigator.serviceWorker.addEventListener('message', (e) => e.data?.type === 'status' && res(e.data)); navigator.serviceWorker.controller?.postMessage({ type: 'status' }); setTimeout(() => res(null), 5000); }));
  out.sizes = await sizes(swStatus);
  const coldBytesTotal = state.bytes;
  out.latency.coldLoad = {
    guideReadyMs: readyMs,
    firstAnswerAfterColdLoadMs: firstAnswerMs,
    offlineReadyMs,
    bytesUntilFirstAnswerKB: kb(coldBytesToFirstAnswer),
    bytesUntilOfflineReadyKB: kb(coldBytesTotal),
    note: 'Temps mur depuis la navigation (Slow 3G + CPU 4×), saisie automatique comprise.',
  };

  /* B. latence de calcul : 30 questions × 5 passages, CPU 4×, mesurée dans la page avec performance.now() */
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  const memBefore = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
  const lat = await page.evaluate((qs) => {
    const g = window.__guide;
    const first = [];
    const all = [];
    for (let pass = 0; pass < 5; pass++) {
      for (const q of qs) {
        const t = performance.now();
        g.ask(q);
        const d = performance.now() - t;
        all.push(d);
        if (pass === 0) first.push(d);
      }
    }
    return { first, all, loadMs: g.loadMs, indexMs: g.indexMs };
  }, cases.inScope.map((c) => c.q));
  const memAfter = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
  out.latency.compute = {
    questions: cases.inScope.length,
    samples: lat.all.length,
    medianMs: r2(pct(lat.all, 50)),
    p95Ms: r2(pct(lat.all, 95)),
    maxMs: r2(Math.max(...lat.all)),
    firstPassMedianMs: r2(pct(lat.first, 50)),
    firstPassP95Ms: r2(pct(lat.first, 95)),
    kbLoadAndIndexMs: r2(lat.loadMs),
    kbParseAndIndexMs: r2(lat.indexMs),
    note: 'Recherche + composition de la réponse, sans l’affichage. CPU ralenti 4×.',
  };
  out.memory = memBefore
    ? {
        usedJSHeapAfterLoadMB: r2(memBefore / 1048576),
        usedJSHeapAfter150QuestionsMB: r2(memAfter / 1048576),
        note: 'performance.memory (Chromium, --enable-precise-memory-info) : tas JS de toute la page (React + site + guide).',
      }
    : { note: 'non disponible' };

  /* C. réseau : 10 questions en ligne puis 10 hors ligne (après « Prêt hors ligne ») */
  const ten = cases.inScope.slice(0, 10).map((c) => c.q);
  let before = state.bytes;
  const reqBefore = state.requests.length;
  for (const q of ten) await askUi(page, q);
  await page.waitForTimeout(3500); // laisse passer une éventuelle requête de fond
  const onlineBytes = state.bytes - before;
  const onlineReqs = state.requests.slice(reqBefore).map((r) => r.url);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  const tOff = Date.now();
  await page.waitForSelector('#guide-q:not([disabled])', { timeout: 30_000 });
  await askUi(page, cases.inScope[20].q);
  const offlineFirstAnswerMs = Date.now() - tOff;
  before = state.bytes;
  for (const q of ten) await askUi(page, q);
  const offlineBytes = state.bytes - before;
  const netBadge = (await page.evaluate(() => navigator.onLine)) ? 'En ligne' : 'Hors ligne'; // port : la page n'affiche plus qu'un statut
  out.network = {
    tenQuestionsOnlineBytes: onlineBytes,
    tenQuestionsOnlineRequests: onlineReqs,
    tenQuestionsOfflineBytes: offlineBytes,
    offlineReloadFirstAnswerMs: offlineFirstAnswerMs,
    offlineBadge: netBadge.trim(),
    cloudLlmEstimate: {
      label: 'ESTIMATION (non mesurée) pour comparaison',
      perQuestionKB: '≈ 4 à 12 Ko (requête HTTPS avec consigne + contexte RAG, réponse JSON en flux, en-têtes TLS/HTTP)',
      tenQuestionsKB: '≈ 40 à 120 Ko, et impossible sans réseau',
      note: 'Ordre de grandeur d’un appel à une API de modèle de langage hébergé ; à titre indicatif seulement.',
    },
  };
  await ctx.close();

  /* D. qualité : tableau de test (dans le navigateur, page hors ligne) */
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.goto(`${BASE}/assistant`);
  await p2.waitForSelector('#guide-q:not([disabled])');
  const evalSet = async (list) =>
    p2.evaluate((items) => items.map((c) => {
      const a = window.__guide.ask(c.q);
      return { q: c.q, lang: c.lang, expected: c.expected ?? [], gotLang: a.lang, confidence: a.confidence, top3: a.sources.slice(0, 3).map((s) => s.id) };
    }), list);
  const rows = await evalSet(cases.inScope);
  for (const r of rows) {
    r.hit1 = r.expected.includes(r.top3[0]);
    r.hit3 = r.top3.some((id) => r.expected.includes(id));
    r.langOk = r.gotLang === r.lang;
  }
  const oos = await evalSet(cases.outOfScope);
  const held = heldOut ? await evalSet(heldOut.inScope) : [];
  for (const r of held) {
    r.hit1 = r.expected.includes(r.top3[0]);
    r.hit3 = r.top3.some((id) => r.expected.includes(id));
    r.langOk = r.gotLang === r.lang;
  }
  out.quality = {
    hitAt1: `${rows.filter((r) => r.hit1).length}/${rows.length}`,
    hitAt3: `${rows.filter((r) => r.hit3).length}/${rows.length}`,
    languageCorrect: `${rows.filter((r) => r.langOk).length}/${rows.length}`,
    outOfScopeFlaggedLow: `${oos.filter((r) => r.confidence === 'low').length}/${oos.length}`,
    rows,
    outOfScope: oos,
    heldOut: held.length
      ? { hitAt1: `${held.filter((r) => r.hit1).length}/${held.length}`, hitAt3: `${held.filter((r) => r.hit3).length}/${held.length}`, languageCorrect: `${held.filter((r) => r.langOk).length}/${held.length}`, rows: held }
      : null,
  };
  await ctx2.close();
  await browser.close();
  if (server) { try { spawn('taskkill', ['/F', '/T', '/PID', String(server.pid)]); } catch { server.kill(); } }

  mkdirSync(join(root, 'docs/assistant'), { recursive: true });
  writeFileSync(join(root, 'docs/assistant/measurements.json'), JSON.stringify(out, null, 2));
  writeFileSync(join(root, 'docs/assistant/measurements.md'), toMarkdown(out));
  console.log(toMarkdown(out).split('\n## Tableau')[0]);
}

function toMarkdown(m) {
  const s = m.sizes;
  const c = m.latency.compute;
  const k = m.latency.coldLoad;
  const n = m.network;
  const q = m.quality;
  const row = (r) => `| ${r.lang} | ${r.q.replace(/\|/g, '/')} | ${r.expected.map((e) => `\`${e}\``).join(' ou ')} | ${r.top3.map((e) => `\`${e}\``).join(', ')} | ${r.hit1 ? '✓' : '✗'} | ${r.hit3 ? '✓' : '✗'} | ${r.confidence} |`;
  return `# Mesures de l'assistant hors ligne (Frugal AI)

Générées par \`node scripts/assistant-measure.mjs\` (porté de vallomar) le ${m.generatedAt.slice(0, 16).replace('T', ' ')} UTC. Données brutes : \`docs/assistant/measurements.json\`. Les mesures d'origine de vallomar, sur leurs données, sont gardées dans \`docs/assistant/vallomar/\`.

## Environnement de test
- Machine : ${m.conditions.machine} (${m.conditions.os})
- Navigateur : ${m.conditions.browser}, Node ${m.conditions.node}
- Processeur ralenti **${m.conditions.cpuThrottling}** (DevTools Protocol), chargement à froid en **${m.conditions.coldNetwork}**, puis réseau **coupé**
- Cible : ${m.conditions.target}

## Résumé
| Mesure | Valeur |
|---|---|
| Code du guide (JS, gzip) | **${s.assistantJsGzipKB} Ko** (${s.assistantFiles.join(', ')}) |
| Base de connaissances | **${s.kbGzipKB} Ko gzip** (${s.kbRawKB} Ko brut) |
| Précache hors ligne total | ${s.precacheFiles} fichiers, ${s.precacheRawKB} Ko brut, ≈ ${s.precacheTransferKB} Ko transférés (gzip + polices) |
| Modèle optionnel | ${s.optionalModelMB} Mo (non livré) |
| Temps de réponse (calcul, CPU 4×) | médiane **${c.medianMs} ms**, p95 **${c.p95Ms} ms** (${c.samples} essais sur ${c.questions} questions) |
| Premier passage (moteur « froid ») | médiane ${c.firstPassMedianMs} ms, p95 ${c.firstPassP95Ms} ms |
| Lecture JSON + indexation de la base (CPU 4×) | ${c.kbParseAndIndexMs} ms (téléchargement Slow 3G compris : ${c.kbLoadAndIndexMs} ms) |
| Première réponse après chargement à froid (Slow 3G, CPU 4×) | ${(k.firstAnswerAfterColdLoadMs / 1000).toFixed(1)} s (${k.bytesUntilFirstAnswerKB} Ko transférés) |
| « Prêt hors ligne » après chargement à froid | ${(k.offlineReadyMs / 1000).toFixed(1)} s (page : ${k.bytesUntilOfflineReadyKB} Ko ; le précache du service worker, ≈ ${s.precacheTransferKB} Ko, n’est pas compté ni ralenti par l’émulation) |
| Première réponse après rechargement **hors ligne** | ${(n.offlineReloadFirstAnswerMs / 1000).toFixed(2)} s |
| Réseau pour 10 questions **en ligne** | **${n.tenQuestionsOnlineBytes} octet(s)**${n.tenQuestionsOnlineRequests.length ? ` (${n.tenQuestionsOnlineRequests.join(', ')})` : ''} |
| Réseau pour 10 questions **hors ligne** | **${n.tenQuestionsOfflineBytes} octet(s)** |
| Même usage avec un LLM hébergé | ${n.cloudLlmEstimate.tenQuestionsKB} (**estimation**, non mesurée) |
| Mémoire (tas JS de toute la page) | ${m.memory.usedJSHeapAfterLoadMB ?? 'non disponible'} Mo après chargement, ${m.memory.usedJSHeapAfter150QuestionsMB ?? '–'} Mo après 150 questions |
| Qualité : hit@1 / hit@3 | **${q.hitAt1}** / **${q.hitAt3}** |
| Langue de réponse correcte | ${q.languageCorrect} |
| Questions hors sujet signalées « confiance faible » | **${q.outOfScopeFlaggedLow}** |
${q.heldOut ? `| Jeu de contrôle (écrit après réglage, non utilisé pour régler) : hit@1 / hit@3 | ${q.heldOut.hitAt1} / ${q.heldOut.hitAt3} (langue ${q.heldOut.languageCorrect}) |\n` : ''}
## Tableau de test (${q.rows.length} questions)
| Langue | Question | Source attendue | Top 3 obtenu | hit@1 | hit@3 | Confiance |
|---|---|---|---|---|---|---|
${q.rows.map(row).join('\n')}

### Hors sujet (doivent être signalées « confiance faible »)
| Langue | Question | Confiance | Sources proches proposées |
|---|---|---|---|
${q.outOfScope.map((r) => `| ${r.lang} | ${r.q} | ${r.confidence} | ${r.top3.join(', ')} |`).join('\n')}
${q.heldOut ? `\n### Jeu de contrôle (${q.heldOut.rows.length} questions écrites après le réglage)\n| Langue | Question | Source attendue | Top 3 obtenu | hit@1 | hit@3 | Confiance |\n|---|---|---|---|---|---|---|\n${q.heldOut.rows.map(row).join('\n')}\n` : ''}
## Limites de ces mesures
- Une seule machine, Chromium headless ; le ralentissement CPU 4× approxime un téléphone d’entrée de gamme, il ne le remplace pas.
- Les temps de calcul excluent l’affichage React ; les temps « à froid » incluent la saisie automatique.
- La mémoire mesurée est celle de toute la page (pas du guide seul).
- Les téléchargements du service worker (précache) ne passent pas par l’émulation Slow 3G de la page : le temps « Prêt hors ligne » est donc optimiste. En théorie, ≈ ${s.precacheTransferKB} Ko à 400 kbit/s demandent environ ${Math.round((s.precacheTransferKB * 8) / 400)} s de plus.
- La comparaison avec un LLM hébergé est une estimation d’ordre de grandeur, pas une mesure.
- Le jeu de test a été écrit par l’équipe : il peut être biaisé vers le vocabulaire du musée.
`;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
