// No-AI mode, including the trap question. Run: node --experimental-strip-types src/lib/guide/fallback.test.ts
import assert from "node:assert/strict";
// @ts-ignore: Node runs this file directly, so the .ts extension is needed.
import { fallbackAnswer } from "./fallback.ts";

const facts = {
  id: "crispr", title: "Les ciseaux du vivant", year: 2012, room: "Santé",
  summary: "Deux chercheuses décrivent un outil qui coupe l'ADN.", meaning: "Des maladies deviennent soignables.", imagined: false,
};

const trap = fallbackAnswer(facts, "Qui a inventé Internet en 2040 ?", "no_key");
assert.equal(trap.confidence, "out_of_scope");
assert.equal(trap.aiCalls, 0);
assert.equal(fallbackAnswer(facts, "Pourquoi est-ce important ?", "timeout").answer, facts.meaning);
assert.match(fallbackAnswer(facts, "Quand est-ce arrivé ?", "error").answer, /2012/);
assert.equal(fallbackAnswer(facts, "Qu'est-ce que je vois ici ?", "refusal").confidence, "unsure");
assert.equal(fallbackAnswer(null, "Bonjour", "no_key").confidence, "out_of_scope");
assert.match(fallbackAnswer({ ...facts, year: 2040, imagined: true }, "Quand ?", "no_key").answer, /imaginée/);
console.log("fallback: 6/6 ok");
