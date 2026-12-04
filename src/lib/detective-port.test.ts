// Checks of the port into Musée 2046 (vallomar's own tests are in detective.test.ts, unchanged).
import { describe, expect, it } from 'vitest';
import { DEMO_SLOT_ID, slots } from '../data/slots';
import { tourById } from '../data/tours';
import { bookingLimit, slotById, slotView, type Decision } from './slots-logic';
import { AUDIT_COLUMNS, auditRow, toCsv, trace } from './detective-audit';

describe('port dans Musée 2046 : créneaux et parcours', () => {
  it('chaque créneau pointe vers un parcours de notre musée', () => {
    for (const s of slots) expect(tourById(s.tourId), `${s.id}: ${s.tourId}`).toBeTruthy();
  });

  it('la décision « corrigé » affiche la valeur corrigée ; le doublon ne bloque pas une place', () => {
    const slot = slotById(DEMO_SLOT_ID)!;
    const v0 = slotView(slot, [], []);
    expect(v0.status).toBe('anomalie');
    expect(v0.displayedFree).toBe(12);
    const d: Decision = { id: 'D-001', slotId: slot.id, anomalyKeys: v0.report.anomalies.map((a) => a.key), status: 'corrige', reason: 'Doublon confirmé', decidedBy: 'test', at: '2026-12-04T00:00:00Z', before: 12, after: 13 };
    const v1 = slotView(slot, [], [d]);
    expect(v1.status).toBe('corrige');
    expect(v1.displayedFree).toBe(13);
    expect(bookingLimit(slot)).toBe(13);
  });
});

describe('ajouts : trace de la cause et ligne d’audit exportable', () => {
  const slot = slotById(DEMO_SLOT_ID)!;
  const v = slotView(slot, [], []);

  it('la trace nomme la cause de l’écart (doublon R-0412, ligne L06 retirée)', () => {
    expect(v.report.anomalies.map(trace)).toEqual(['R-0412 comptée deux fois (ligne L06 retirée)']);
  });

  it('une décision donne une ligne d’audit : qui, quand, quoi, pourquoi, effet', () => {
    const d: Decision = { id: 'D-001', slotId: slot.id, anomalyKeys: ['duplicate:R-0412'], status: 'corrige', reason: 'Doublon confirmé; même horodatage', decidedBy: 'Aïcha', at: '2026-12-04T10:00:00.000Z', before: 12, after: 13 };
    expect(auditRow(d)).toEqual(['D-001', '2026-12-04T10:00:00.000Z', 'S-2030-SAM-14', 'correction acceptée', 'Aïcha', 'Doublon confirmé; même horodatage', '12', '13', '13', 'duplicate:R-0412']);
    const csv = toCsv([d, { ...d, id: 'D-002', status: 'a-verifier', reason: 'Contacter "Mariem"' }]).split('\r\n');
    expect(csv[0]).toBe(AUDIT_COLUMNS.join(';'));
    expect(csv[1]).toContain(';"Doublon confirmé; même horodatage";');
    expect(csv[2]).toContain(';laissé à vérifier;');
    expect(csv[2]).toContain(';"Contacter ""Mariem""";12;13;12;');
  });
});
