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
// narrow then wide: the page must shrink back
const p = await b.newPage({ viewport: { width: 390, height: 800 } });
await p.goto(`${base}/`, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(1200);
const g = await gap(p);
check(g < 80, `390 → 1440 resize: page ends with its footer (${g} px below)`);
await b.close();
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
