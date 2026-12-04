import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// src/chemin/wings.ts copies the room titles (the client header must not ship the whole collection): they must match.
const data = JSON.parse(readFileSync(new URL("../src/data/exhibits.json", import.meta.url), "utf8"));
const src = readFileSync(new URL("../src/chemin/wings.ts", import.meta.url), "utf8");

test("the menu's rooms are the collection's rooms, in order", () => {
  const rooms = [...src.matchAll(/\{ id: "(\w+)", name: "([^"]+)" \}/g)].map((m) => ({ id: m[1], title: m[2] }));
  assert.deepEqual(rooms, data.rooms.map((r) => ({ id: r.id, title: r.title })));
});
