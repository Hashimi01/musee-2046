// Data Detective tests, ported from vallomar/src/lib/detective.test.ts (vitest) to node:test: same cases,
// same expected values. Run with `npm test`.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tsImport } from "./ts-import.mjs";

const { applyCorrections, computeFree, detectAnomalies, runCheck } = await tsImport("lib/detective.ts");
const { seedReservations, slots, DEMO_SLOT_ID } = await tsImport("data/slots.ts");

const r = (row, id, places, visitor = "V" + row, createdAt = "2026-12-01T10:00:" + row.slice(1).padStart(2, "0") + "Z") => ({
  row, id, slotId: "S", visitor, places, createdAt,
});
/** vitest toMatchObject: every given field is equal */
const match = (obj, partial) => { for (const [k, v] of Object.entries(partial)) assert.deepEqual(obj[k], v, k); };

describe("computeFree", () => {
  it("cas normal : capacité − somme des places", () => {
    const res = [r("L1", "A", 3), r("L2", "B", 2), r("L3", "C", 5)];
    assert.deepEqual(computeFree(20, res), { capacity: 20, reserved: 10, free: 10 });
    assert.deepEqual(detectAnomalies(res, 20), []);
  });

  it("une valeur manquante est comptée 0 par le calcul affiché", () => {
    assert.equal(computeFree(10, [r("L1", "A", 2), r("L2", "B", null)]).free, 8);
  });
});

describe("créneau de démonstration (doublon)", () => {
  const slot = slots.find((s) => s.id === DEMO_SLOT_ID);
  const data = seedReservations.filter((x) => x.slotId === DEMO_SLOT_ID);

  it("affiche 12 places libres avant correction", () => {
    assert.deepEqual(computeFree(slot.capacity, data), { capacity: 40, reserved: 28, free: 12 });
  });

  it("détecte que R-0412 apparaît deux fois", () => {
    const anomalies = detectAnomalies(data, slot.capacity);
    assert.equal(anomalies.length, 1);
    match(anomalies[0], { type: "duplicate", reservationId: "R-0412", rows: ["L04", "L06"], affectedRows: ["L06"], reservedDelta: -1, estimated: false });
  });

  it("passe de 12 à 13 places libres après correction (27 réservées sur 40)", () => {
    const report = runCheck(slot.capacity, data);
    assert.equal(report.before.free, 12);
    assert.deepEqual(report.after, { capacity: 40, reserved: 27, free: 13 });
    assert.equal(report.delta, 1);
  });

  it("rejouer le contrôle plusieurs fois donne toujours le même résultat et ne modifie pas les données", () => {
    const snapshot = JSON.stringify(data);
    const results = Array.from({ length: 5 }, () => runCheck(slot.capacity, data));
    results.forEach((rep) => {
      assert.equal(rep.before.free, 12);
      assert.equal(rep.after.free, 13);
    });
    assert.equal(JSON.stringify(data), snapshot);
    // corriger un jeu déjà corrigé ne change plus rien (idempotence)
    const once = results[0].corrected;
    assert.deepEqual(runCheck(slot.capacity, once).anomalies, []);
    assert.equal(runCheck(slot.capacity, once).after.free, 13);
  });
});

describe("valeur manquante", () => {
  const slot = slots.find((s) => s.demo === "missing");
  const data = seedReservations.filter((x) => x.slotId === slot.id);

  it("repère la réservation sans nombre de places et estime au moins 1 place", () => {
    const report = runCheck(slot.capacity, data);
    assert.equal(report.before.free, 13);
    assert.equal(report.anomalies.length, 1);
    match(report.anomalies[0], { type: "missing", reservationId: "R-0609", estimated: true });
    assert.equal(report.after.free, 12);
  });
});

describe("incohérences et doublons probables", () => {
  it("signale un nombre de places négatif ou supérieur à la capacité", () => {
    const a = detectAnomalies([r("L1", "A", -2), r("L2", "B", 50), r("L3", "C", 2.5), r("L4", "D", 3)], 40);
    assert.deepEqual(a.map((x) => x.type), ["inconsistent", "inconsistent", "inconsistent"]);
  });

  it("signale un doublon probable : même visiteur, même horodatage, références différentes", () => {
    const res = [r("L1", "A", 2, "Sara", "t1"), r("L2", "B", 2, "sara ", "t1"), r("L3", "C", 1)];
    const a = detectAnomalies(res, 40);
    assert.equal(a.length, 1);
    match(a[0], { type: "duplicate", estimated: true, affectedRows: ["L2"] });
    assert.deepEqual(applyCorrections(res, a).map((x) => x.row), ["L1", "L3"]);
  });

  it("une réservation ajoutée par un visiteur est prise en compte dans les deux calculs", () => {
    const slot = slots.find((s) => s.id === DEMO_SLOT_ID);
    const data = [...seedReservations.filter((x) => x.slotId === DEMO_SLOT_ID), { ...r("U1", "R-9001", 3), slotId: DEMO_SLOT_ID }];
    const rep = runCheck(slot.capacity, data);
    assert.equal(rep.before.free, 9);
    assert.equal(rep.after.free, 10);
  });
});

describe("port dans Musée 2046 : créneaux et parcours", () => {
  it("chaque créneau pointe vers un parcours de notre musée", async () => {
    const { tourById } = await tsImport("data/tours.ts");
    for (const s of slots) assert.ok(tourById(s.tourId), `${s.id}: parcours ${s.tourId} introuvable`);
  });

  it("slotView et bookingLimit : la décision « corrigé » affiche la valeur corrigée", async () => {
    const { slotView, bookingLimit, slotById } = await tsImport("lib/slots-logic.ts");
    const slot = slotById(DEMO_SLOT_ID);
    const v0 = slotView(slot, [], []);
    assert.equal(v0.status, "anomalie");
    assert.equal(v0.displayedFree, 12);
    const d = { id: "D-001", slotId: slot.id, anomalyKeys: v0.report.anomalies.map((a) => a.key), status: "corrige", reason: "Doublon confirmé", decidedBy: "test", at: "2026-12-04T00:00:00Z", before: 12, after: 13 };
    const v1 = slotView(slot, [], [d]);
    assert.equal(v1.status, "corrige");
    assert.equal(v1.displayedFree, 13);
    assert.equal(bookingLimit(slot), 13); // le doublon R-0412 ne bloque pas une place
  });
});
