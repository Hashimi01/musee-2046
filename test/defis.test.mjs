import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Our 5 challenges must each have the same presence: map label, wing banner, «Nos 5 défis» card, «Toutes les salles» menu.
const NAMES = ["Copilote Responsable", "Frugal AI", "Data Detective", "IA qu'à demander", "GreenSkill"];
const js = readFileSync(new URL("../public/chemin.js", import.meta.url), "utf8");
const menu = readFileSync(new URL("../src/chemin/wings.ts", import.meta.url), "utf8");
// public/chemin.js is minified: match with optional spaces
const defis = [...js.matchAll(/\{\s*wing:\s*"(\w+)",\s*name:\s*"([^"]+)"/g)].map((m) => ({ wing: m[1], name: m[2] }));

test("the 5 challenges, each once, each in a real wing on the map", () => {
  assert.deepEqual(defis.map((d) => d.name).sort(), [...NAMES].sort());
  for (const d of defis) assert.match(js, new RegExp(`\\b${d.wing}:\\s*\\[\\d,\\s*\\d\\]`), `${d.name}: wing ${d.wing} is on the map`);
});

test("map labels, wing banners and the legend are drawn for the challenges (counted in a browser by scripts/e2e-walk.mjs)", () => {
  assert.ok(js.includes('class="defi" href='), "map: challenge labels");
  assert.ok(js.includes('<div class="defi-banner">'), "wing: challenge banners");
  assert.ok(js.includes('class="map-key"'), "map: the key of challenge pins");
  assert.match(js, /défis<\/h2><ul>/, "legend: one card per challenge");
});

test("the «Toutes les salles» menu names every challenge", () => {
  for (const n of NAMES) assert.ok(menu.includes(n), `menu: ${n}`);
});
