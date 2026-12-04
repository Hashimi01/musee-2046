import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEngine } from '../src/assistant/engine';
import type { KbIndex } from '../src/assistant/types';

const kb = JSON.parse(readFileSync(new URL('../public/kb/index.json', import.meta.url), 'utf8')) as KbIndex;
const cases = JSON.parse(readFileSync(new URL('./guide-cases.json', import.meta.url), 'utf8')) as {
  inScope: Array<{ lang: 'fr' | 'en' | 'ar'; q: string; expected: string[] }>;
  outOfScope: Array<{ lang: 'fr' | 'en' | 'ar'; q: string }>;
};
const engine = createEngine(kb);

describe('Guide du musée (moteur local)', () => {
  it('la base locale reste petite et ne contient pas les mots de visiteurs (non fiables)', () => {
    const raw = readFileSync(new URL('../public/kb/index.json', import.meta.url), 'utf8');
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
    for (const c of cases.inScope) for (const s of engine.ask(c.q).sources) expect(s.url).toMatch(/^\/(oeuvres|salles|visites|reservations|a-propos|assistant|mcp|frise)?/);
  });

  it('tolère les fautes de frappe et reconnaît un mot hassaniya (expérimental)', () => {
    expect(engine.ask('vacin imprimé dans un village').sources[0].id).toBe('oeuvre:vaccin-village');
    expect(engine.ask('أمان في الصحراء').hassaniya).toBe(true);
  });
});
