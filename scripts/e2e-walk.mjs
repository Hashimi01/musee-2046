// End-to-end checks of the walk ("/"), in a real browser. Needs Playwright (not an app dependency):
//   npx -y -p playwright node scripts/e2e-walk.mjs [http://localhost:3000]
// Checks, at 360, 390 and 1440 px: no page error, no sideways scroll, the map's labels take the click
// (Billetterie, Salle des machines), the page ends with its footer (< 80 px below, also after a resize),
// «Voir les N autres» reveals a room, one Tab stop per work.
import { chromium } from "playwright";

const base = process.argv[2] || process.env.BASE || "http://localhost:3000";
const b = await chromium.launch();
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? "PASS" : "FAIL"} ${what}`); if (!ok) failed++; };
const gap = (p) => p.evaluate(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight; y += 900) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 15)); }
  await new Promise((r) => setTimeout(r, 400));
  const f = document.querySelector("footer.end").getBoundingClientRect();
  return Math.round(document.documentElement.scrollHeight - (f.bottom + scrollY));
});

for (const w of [360, 390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: w < 800 ? 800 : 900 } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${base}/`, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  check(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${w}: no sideways scroll`);
  for (const [id, name] of [["billetterie", "Billetterie"], ["machines", "Salle des machines"]]) {
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
    const a = p.locator(`#iso-labels a[data-w="${id}"]`);
    check((await a.textContent()).includes(name), `${w}: map label names «${name}»`);
    let ok = true; try { await a.click({ timeout: 3000 }); } catch { ok = false; }
    await p.waitForTimeout(900);
    const top = await p.evaluate((id) => Math.round(document.getElementById(`w-${id}`).getBoundingClientRect().top), id);
    check(ok && Math.abs(top) < 120, `${w}: clicking «${name}» on the map goes to it (top ${top})`);
  }
  const g = await gap(p);
  check(g < 80, `${w}: page ends with its footer (${g} px below)`);
  const tabs = await p.evaluate(() => [...document.querySelectorAll('a[href], button, input, textarea, select, [tabindex]:not([tabindex="-1"])')]
    .filter((x) => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length && getComputedStyle(x).visibility !== "hidden" && !x.closest("[aria-hidden=true], [hidden], details:not([open]) > :not(summary)")).length);
  const works = await p.evaluate(() => document.querySelectorAll(".work:not([hidden])").length);
  const perWork = await p.evaluate(() => [...document.querySelectorAll(".work:not([hidden])")].every((li) => li.querySelectorAll('a[href]:not([tabindex="-1"]), button:not([tabindex="-1"])').length === 1));
  check(perWork, `${w}: one Tab stop per work (${works} works shown, ${tabs} stops on the page)`);
  const more = p.locator("#w-sante button.more");
  const before = await p.evaluate(() => document.querySelectorAll("#w-sante .work:not([hidden])").length);
  await more.scrollIntoViewIfNeeded(); await more.click(); await p.waitForTimeout(500);
  const after = await p.evaluate(() => document.querySelectorAll("#w-sante .work:not([hidden])").length);
  check(before === 3 && after > 3, `${w}: «Voir les autres» reveals the room (${before} → ${after})`);
  check((await gap(p)) < 80, `${w}: still no empty space after revealing`);
  check(errs.length === 0, `${w}: no page error ${errs.join(" | ")}`);
  await p.close();
}
// the 5 challenges on the map, at every width: visible, never covering each other, once each everywhere
const NAMES = ["Copilote Responsable", "Frugal AI", "Data Detective", "IA qu'à demander", "GreenSkill"];
for (const w of [390, 768, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto(`${base}/`, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  const r = await p.evaluate((NAMES) => {
    const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && r.width > 8 && r.height > 8; };
    const labels = [...document.querySelectorAll("#iso-labels a.defi")];
    const boxes = [...document.querySelectorAll("#iso-labels a")].map((a) => a.getBoundingClientRect()); // rooms and challenges
    let overlap = 0;
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = boxes[i], B = boxes[j];
      if (A.left < B.right - 2 && B.left < A.right - 2 && A.top < B.bottom - 2 && B.top < A.bottom - 2) overlap++;
    }
    const key = document.querySelector(".map-key");
    const where = { map: "#iso-labels", legend: "#defis", banners: "#wings", menu: "nav[aria-label='Navigation principale']" };
    const counts = NAMES.map((n) => Object.fromEntries(Object.entries(where).map(([k, s]) => [k, document.querySelector(s).textContent.split(n).length - 1])));
    return { labels: labels.length, allVisible: labels.every(vis), overlap, keyShown: !!key && vis(key), keyText: key?.textContent || "", tilesAccent: document.querySelectorAll(".tile.challenge").length, counts };
  }, NAMES);
  check(r.labels === 5 && r.allVisible && r.tilesAccent === 5, `${w}: 5 challenge tiles on the map (Copilote has its own), accent, all visible`);
  check(await p.evaluate(() => document.querySelectorAll(".map-key li").length) === 5, `${w}: the key has 5 cards, one per challenge`);
  check(r.overlap === 0, `${w}: no map label covers another (${r.overlap})`);
  const named = (txt) => NAMES.every((n) => txt.includes(n));
  check(r.keyShown && named(r.keyText), `${w}: every challenge named in the key under the map`);
  check(r.counts.every((c) => c.map === 1 && c.legend >= 1 && c.banners >= 1 && c.menu >= 1), `${w}: each challenge on map, legend, wing banner and menu ${JSON.stringify(r.counts.map((c) => Object.values(c).join("/")))}`);
  await p.close();
}
// «Demander au guide» in the header: visible at every width; home guide on the plan, the work's guide on the walk
for (const w of [360, 390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: w < 800 ? 800 : 900 } });
  await p.goto(`${base}/`, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  const ask = p.locator("header a[data-ask-guide]:visible").first();
  check(await ask.isVisible(), `${w}: «Demander au guide» visible in the header`);
  await ask.click(); await p.waitForTimeout(900);
  check(await p.evaluate(() => !!document.activeElement?.closest("#home-guide")), `${w}: on the plan it focuses the home guide`);
  await p.evaluate(() => document.querySelector('.work[data-id="crispr"]').scrollIntoView({ block: "center" })); await p.waitForTimeout(700);
  await ask.click(); await p.waitForTimeout(900);
  check(await p.evaluate(() => !!document.querySelector(".sheet") && !!document.activeElement?.closest(".sheet .guide-slot")), `${w}: on the walk it opens the guide in front of the work`);
  await p.close();
}
{
  const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.goto(`${base}/mcp`, { waitUntil: "networkidle" });
  await p.locator("header a[data-ask-guide]:visible").first().click(); await p.waitForURL((u) => u.pathname === "/"); await p.waitForTimeout(1500);
  check(await p.evaluate(() => !!document.activeElement?.closest("#home-guide")), "390: from /mcp it leads to the home guide");
  await p.close();
}
// desktop CLS during load (PageSpeed measured 0.32 on .map-text before)
{
  const p = await b.newPage({ viewport: { width: 1350, height: 940 } });
  await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(`${base}/`, { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
  const cls = await p.evaluate(() => window.__cls);
  check(cls < 0.02, `1350: CLS during load ${cls.toFixed(4)} < 0.02`);
  await p.close();
}
// narrow then wide: the page must shrink back
const p = await b.newPage({ viewport: { width: 390, height: 800 } });
await p.goto(`${base}/`, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(1200);
const g = await gap(p);
check(g < 80, `390 → 1440 resize: page ends with its footer (${g} px below)`);
await b.close();
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
