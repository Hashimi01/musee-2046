import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("../src/data/exhibits.json", import.meta.url), "utf8"));
const roomIds = new Set(data.rooms.map((r) => r.id));
const THIS_YEAR = 2026;

test("every exhibit id is unique", () => {
  const ids = data.exhibits.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("every exhibit belongs to a known room, and every room has exhibits", () => {
  for (const e of data.exhibits) assert.ok(roomIds.has(e.room), `${e.id}: unknown room ${e.room}`);
  for (const r of roomIds) assert.ok(data.exhibits.some((e) => e.room === r), `room ${r} is empty`);
});

test("years stay inside the museum's span, 2006 to 2046", () => {
  for (const e of data.exhibits) assert.ok(e.year >= 2006 && e.year <= 2046, `${e.id}: ${e.year}`);
});

test("the future is always labelled as imagined, the past never is", () => {
  for (const e of data.exhibits) assert.equal(e.speculative, e.year > THIS_YEAR, e.id);
});

test("real facts cite a source, imagined ones say so in the text", () => {
  for (const e of data.exhibits) {
    if (e.speculative) assert.match(e.summary, /imagin/i, e.id);
    else assert.ok(e.sources.length > 0 && e.sources.every((s) => s.startsWith("https://")), e.id);
  }
});

test("texts are filled in and short enough for a card", () => {
  for (const e of data.exhibits) {
    for (const k of ["title", "summary", "meaning"]) assert.ok(e[k]?.trim(), `${e.id}.${k} is empty`);
    assert.ok(e.title.length <= 60, `${e.id}: title too long`);
    assert.ok(e.summary.length <= 280, `${e.id}: summary too long`);
  }
});
