import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Our 5 challenges must each have the same presence: map label, wing banner, «Nos 5 défis» card, «Toutes les salles» menu.
const NAMES = ["Copilote Responsable", "Frugal AI", "Data Detective", "IA qu'à demander", "GreenSkill"];
const js = readFileSync(new URL("../public/chemin.js", import.meta.url), "utf8");
const menu = readFileSync(new URL("../src/chemin/wings.ts", import.meta.url), "utf8");
const block = js.slice(js.indexOf("const DEFIS = ["), js.indexOf("];", js.indexOf("const DEFIS = [")));
const defis = [...block.matchAll(/\{ wing: "(\w+)", name: "([^"]+)"/g)].map((m) => ({ wing: m[1], name: m[2] }));
const pos = js.slice(js.indexOf("const POS = {"), js.indexOf("};", js.indexOf("const POS = {")));

test("the 5 challenges, each once, each in a real wing on the map", () => {
  assert.deepEqual(defis.map((d) => d.name).sort(), [...NAMES].sort());
  for (const d of defis) assert.match(pos, new RegExp(`\\b${d.wing}: \\[`), `${d.name}: wing ${d.wing} is on the map`);
});

test("map labels, wing banners and the legend are all drawn from the same list", () => {
  assert.match(js, /class="defi" href="\$\{wingHref\(w\.id\)\}" data-w="\$\{w\.id\}">\$\{defisOf\(w\)\.map/, "map label: one line per challenge of the wing");
  assert.match(js, /defisOf\(w\)\.map\(\(d\) => `<div class="defi-banner">/, "wing: one banner per challenge");
  assert.match(js, /Nos \$\{DEFIS\.length\} défis<\/h2><ul>\$\{DEFIS\.map/, "legend: one card per challenge");
  assert.match(js, /plan\.innerHTML = WINGS\.map/, "every wing has a tile");
});

test("the «Toutes les salles» menu names every challenge", () => {
  for (const n of NAMES) assert.ok(menu.includes(n), `menu: ${n}`);
});
