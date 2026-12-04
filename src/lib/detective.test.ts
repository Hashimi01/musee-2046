import { describe, expect, it } from 'vitest';
import { applyCorrections, computeFree, detectAnomalies, runCheck, type Reservation } from './detective';
import { seedReservations, slots, DEMO_SLOT_ID } from '../data/slots';

const r = (row: string, id: string, places: number | null, visitor = 'V' + row, createdAt = '2026-12-01T10:00:' + row.slice(1).padStart(2, '0') + 'Z'): Reservation => ({
  row, id, slotId: 'S', visitor, places, createdAt,
});

describe('computeFree', () => {
  it('cas normal : capacité − somme des places', () => {
    const res = [r('L1', 'A', 3), r('L2', 'B', 2), r('L3', 'C', 5)];
    expect(computeFree(20, res)).toEqual({ capacity: 20, reserved: 10, free: 10 });
    expect(detectAnomalies(res, 20)).toEqual([]);
  });

  it('une valeur manquante est comptée 0 par le calcul affiché', () => {
    expect(computeFree(10, [r('L1', 'A', 2), r('L2', 'B', null)]).free).toBe(8);
  });
});

describe('créneau de démonstration (doublon)', () => {
  const slot = slots.find((s) => s.id === DEMO_SLOT_ID)!;
  const data = seedReservations.filter((x) => x.slotId === DEMO_SLOT_ID);

  it('affiche 12 places libres avant correction', () => {
    expect(computeFree(slot.capacity, data)).toEqual({ capacity: 40, reserved: 28, free: 12 });
  });

  it('détecte que R-0412 apparaît deux fois', () => {
    const anomalies = detectAnomalies(data, slot.capacity);
    expect(anomalies).toHaveLength(1);
    expect(anomalies[0]).toMatchObject({
      type: 'duplicate', reservationId: 'R-0412', rows: ['L04', 'L06'], affectedRows: ['L06'], reservedDelta: -1, estimated: false,
    });
  });

  it('passe de 12 à 13 places libres après correction (27 réservées sur 40)', () => {
    const report = runCheck(slot.capacity, data);
    expect(report.before.free).toBe(12);
    expect(report.after).toEqual({ capacity: 40, reserved: 27, free: 13 });
    expect(report.delta).toBe(1);
  });

  it('rejouer le contrôle plusieurs fois donne toujours le même résultat et ne modifie pas les données', () => {
    const snapshot = JSON.stringify(data);
    const results = Array.from({ length: 5 }, () => runCheck(slot.capacity, data));
    results.forEach((rep) => {
      expect(rep.before.free).toBe(12);
      expect(rep.after.free).toBe(13);
    });
    expect(JSON.stringify(data)).toBe(snapshot);
    // corriger un jeu déjà corrigé ne change plus rien (idempotence)
    const once = results[0].corrected;
    expect(runCheck(slot.capacity, once).anomalies).toEqual([]);
    expect(runCheck(slot.capacity, once).after.free).toBe(13);
  });
});

describe('valeur manquante', () => {
  const slot = slots.find((s) => s.demo === 'missing')!;
  const data = seedReservations.filter((x) => x.slotId === slot.id);

  it('repère la réservation sans nombre de places et estime au moins 1 place', () => {
    const report = runCheck(slot.capacity, data);
    expect(report.before.free).toBe(13);
    expect(report.anomalies).toHaveLength(1);
    expect(report.anomalies[0]).toMatchObject({ type: 'missing', reservationId: 'R-0609', estimated: true });
    expect(report.after.free).toBe(12);
  });
});

describe('incohérences et doublons probables', () => {
  it('signale un nombre de places négatif ou supérieur à la capacité', () => {
    const a = detectAnomalies([r('L1', 'A', -2), r('L2', 'B', 50), r('L3', 'C', 2.5), r('L4', 'D', 3)], 40);
    expect(a.map((x) => x.type)).toEqual(['inconsistent', 'inconsistent', 'inconsistent']);
  });

  it('signale un doublon probable : même visiteur, même horodatage, références différentes', () => {
    const res = [r('L1', 'A', 2, 'Sara', 't1'), r('L2', 'B', 2, 'sara ', 't1'), r('L3', 'C', 1)];
    const a = detectAnomalies(res, 40);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ type: 'duplicate', estimated: true, affectedRows: ['L2'] });
    expect(applyCorrections(res, a).map((x) => x.row)).toEqual(['L1', 'L3']);
  });

  it('une réservation ajoutée par un visiteur est prise en compte dans les deux calculs', () => {
    const slot = slots.find((s) => s.id === DEMO_SLOT_ID)!;
    const data = [...seedReservations.filter((x) => x.slotId === DEMO_SLOT_ID), { ...r('U1', 'R-9001', 3), slotId: DEMO_SLOT_ID }];
    const rep = runCheck(slot.capacity, data);
    expect(rep.before.free).toBe(9);
    expect(rep.after.free).toBe(10);
  });
});
