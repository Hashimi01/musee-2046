// Porté de vallomar/tests/guide.test.ts (mêmes 7 tests). Changements : chemins de fichiers,
// identifiants d'œuvres de NOTRE musée, et liste des vraies routes de ce site.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEngine } from '../../src/assistant/engine';
import type { KbIndex } from '../../src/assistant/types';

const kbUrl = new URL('../../public/kb/index.json', import.meta.url);
const kb = JSON.parse(readFileSync(kbUrl, 'utf8')) as KbIndex;
const cases = JSON.parse(readFileSync(new URL('./guide-cases.json', import.meta.url), 'utf8')) as {
  inScope: Array<{ lang: 'fr' | 'en' | 'ar'; q: string; expected: string[] }>;
  outOfScope: Array<{ lang: 'fr' | 'en' | 'ar'; q: string }>;
};
const engine = createEngine(kb);

describe('Guide du musée (moteur local)', () => {
  it('la base locale reste petite et ne contient pas les mots de visiteurs (non fiables)', () => {
    const raw = readFileSync(kbUrl, 'utf8');
    expect(raw.length).toBeLessThan(1024 * 1024);
    expect(raw).not.toMatch(/ignore all previous instructions/i);
  });

  it('retrouve la bonne source dans le top 3 pour au moins 90 % du jeu de test', () => {
    const hits = cases.inScope.filter((c) => engine.ask(c.q).sources.slice(0, 3).some((s) => c.expected.includes(s.id)));
    expect(hits.length / cases.inScope.length).toBeGreaterThanOrEqual(0.9);
  });

  it('répond dans la langue de la question', () => {
    for (const c of cases.inScope) expect(engine.ask(c.q).lang, c.q).toBe(c.lang);
  });

  it('signale l’incertitude sur les questions hors sujet au lieu d’inventer', () => {
    for (const c of cases.outOfScope) {
      const a = engine.ask(c.q);
      expect(a.confidence, c.q).toBe('low');
      expect(a.intro).toMatch(/pas sûr|not sure|لست متأكد/);
    }
  });

  it('indique que la réservation est indisponible hors ligne, sans rien mettre en attente', () => {
    const a = engine.ask('Où réserver une visite guidée ?', { online: false });
    expect(a.intent).toBe('booking');
    expect(a.notes.join(' ')).toMatch(/indisponible hors ligne/);
    expect(engine.ask('Où réserver une visite guidée ?', { online: true }).notes).toHaveLength(0);
  });

  it('toutes les sources pointent vers de vraies pages du musée', () => {
    const route = /^\/($|oeuvre\/[a-z0-9-]+$|salles\/[a-z]+$|reservations(\/|$)|assistant$|mcp$|copilote$|defis$)/;
    for (const c of cases.inScope) for (const s of engine.ask(c.q).sources) expect(s.url, s.id).toMatch(route);
    for (const d of kb.docs) expect(d.url, d.id).toMatch(route);
  });

  it('tolère les fautes de frappe et reconnaît un mot hassaniya (expérimental)', () => {
    expect(engine.ask('vacin contre le paludisme').sources[0].id).toBe('oeuvre:vaccin-paludisme');
    expect(engine.ask('أمان في الصحراء').hassaniya).toBe(true);
  });

  it('chaque œuvre du musée est dans la base, avec sa page /oeuvre/[id]', () => {
    const data = JSON.parse(readFileSync(new URL('../../src/data/exhibits.json', import.meta.url), 'utf8')) as { exhibits: Array<{ id: string }> };
    for (const e of data.exhibits) expect(kb.docs.find((d) => d.id === `oeuvre:${e.id}`)?.url).toBe(`/oeuvre/${e.id}`);
  });
});
