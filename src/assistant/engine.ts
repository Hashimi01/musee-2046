/**
 * Moteur du « Guide du musée » : recherche hybride locale (BM25 + 3-grammes hachés)
 * et composition extractive de la réponse. Aucun modèle, aucun réseau, aucune dépendance.
 * Fonctionne à l'identique dans le navigateur et dans Node (tests, mesures).
 */
import { charVector, dequantize, isArabic, jaccard, normalize, tokenize, trigrams } from './text';
import type { GuideLang, KbDoc, KbIndex } from './types';

export type Confidence = 'high' | 'medium' | 'low';
export type Intent = 'help' | 'booking' | 'duration' | 'who' | 'when' | 'search';

export interface AnswerItem {
  title: string;
  url: string;
  detail?: string;
}
export interface Source {
  id: string;
  title: string;
  url: string;
  type: KbDoc['type'];
  score: number;
}
export interface Answer {
  lang: GuideLang;
  intent: Intent;
  confidence: Confidence;
  /** meilleur score de recherche et part des mots de la question retrouvés (0-1) */
  score: number;
  coverage: number;
  intro: string;
  items: AnswerItem[];
  notes: string[];
  sources: Source[];
  hassaniya: boolean;
  /** temps de calcul (ms) */
  ms: number;
}

export interface AskOptions {
  lang?: GuideLang | 'auto';
  simple?: boolean;
  online?: boolean;
  /** langue de l'interface, utilisée quand la langue de la question est ambiguë */
  uiLang?: GuideLang;
}

const S = {
  fr: {
    help: 'Je suis le guide du musée. Posez une question sur les œuvres, les salles, les visites guidées ou la réservation. Exemples :',
    examples: ['Quelles œuvres parlent de l’eau potable ?', 'Que visiter en 20 minutes ?', 'Où réserver une visite guidée ?'],
    unsure: 'Je ne suis pas sûr de pouvoir répondre à cette question avec les informations du musée. Voici les contenus les plus proches :',
    found: 'Voici les œuvres et pages du musée qui correspondent le mieux :',
    foundShort: 'Voici ce que j’ai trouvé :',
    who: (t: string, by: string, c: string, y: number) => `« ${t} » (${y}) : ${by}${c ? ` · ${c}` : ""}.`,
    when: (t: string, y: number) => `« ${t} » date de ${y}.`,
    booking: 'Pour réserver une visite guidée :',
    bookingOffline: 'Réservation indisponible hors ligne : reconnectez-vous pour réserver. Rien n’est mis en attente.',
    slots: (l: string) => `Créneaux : ${l}`,
    duration: (n: number) => `En ${n} minutes, comptez environ 5 minutes par œuvre. Proposition de parcours :`,
    durationTour: (n: number) => `En ${n} minutes, cette visite guidée tient dans votre temps :`,
    shortestTour: (t: string, m: number) => `Visite guidée la plus courte : « ${t} » (${m} min).`,
    fiction: 'Futur imaginé (œuvre imaginée)',
    real: 'Fait réel',
    room: 'Salle',
  },
  en: {
    help: 'I am the museum guide. Ask about exhibits, rooms, guided tours or booking. Examples:',
    examples: ['Which exhibits are about drinking water?', 'What can I see in 20 minutes?', 'How do I book a guided tour?'],
    unsure: 'I am not sure I can answer this with the museum’s information. Here are the closest items:',
    found: 'Here are the museum exhibits and pages that match best:',
    foundShort: 'Here is what I found:',
    who: (t: string, by: string, c: string, y: number) => `“${t}” (${y}): ${by}${c ? ` · ${c}` : ""}.`,
    when: (t: string, y: number) => `“${t}” dates from ${y}.`,
    booking: 'To book a guided tour:',
    bookingOffline: 'Booking is unavailable offline: reconnect to book. Nothing is queued.',
    slots: (l: string) => `Slots: ${l}`,
    duration: (n: number) => `In ${n} minutes, allow about 5 minutes per exhibit. Suggested route:`,
    durationTour: (n: number) => `In ${n} minutes, this guided tour fits your time:`,
    shortestTour: (t: string, m: number) => `Shortest guided tour: “${t}” (${m} min).`,
    fiction: 'Imagined future (imagined exhibit)',
    real: 'Real fact',
    room: 'Room',
  },
  ar: {
    help: 'أنا مرشد المتحف. اسأل عن المعروضات أو القاعات أو الجولات المصحوبة أو الحجز. أمثلة:',
    examples: ['ما المعروضات التي تتحدث عن ماء الشرب؟', 'ماذا أزور في 20 دقيقة؟', 'كيف أحجز جولة مصحوبة؟'],
    unsure: 'لست متأكدًا من أنني أستطيع الإجابة عن هذا السؤال بمعلومات المتحف. هذه أقرب المحتويات:',
    found: 'هذه معروضات وصفحات المتحف الأكثر صلة بسؤالك:',
    foundShort: 'هذا ما وجدته:',
    who: (t: string, by: string, c: string, y: number) => `«${t}» (${y}): ${by}${c ? ` · ${c}` : ""}.`,
    when: (t: string, y: number) => `يعود «${t}» إلى سنة ${y}.`,
    booking: 'لحجز جولة مصحوبة:',
    bookingOffline: 'الحجز غير متاح دون اتصال: أعد الاتصال للحجز. لا يُحفظ أي طلب في الانتظار.',
    slots: (l: string) => `المواعيد: ${l}`,
    duration: (n: number) => `في ${n} دقيقة، احسب نحو 5 دقائق لكل معروض. مسار مقترح:`,
    durationTour: (n: number) => `في ${n} دقيقة، تناسب هذه الجولة وقتك:`,
    shortestTour: (t: string, m: number) => `أقصر جولة مصحوبة: «${t}» (${m} دقيقة).`,
    fiction: 'مستقبل متخيَّل (معروض متخيَّل)',
    real: 'واقعة حقيقية',
    room: 'قاعة',
  },
} as const;

export const STRINGS = S;

/** Parcours par défaut quand aucun thème n'est donné (une œuvre forte par salle, puis d'autres). */
const HIGHLIGHTS = ['muraille-verte', 'chinguetti-1', 'mille-langues', 'serres-brouillard', 'vaccin-village', 'canard-pollution', 'webb', 'dessalement-nouadhibou'];

const RE = {
  booking: /\b(reserv\w*|book\w*|billet\w*|ticket\w*|inscri\w*|nhjez)\b|حجز|احجز|نحجز|تذكر/,
  duration: /(\d{1,3})\s*(min\w*|mn|دقيق\w*|دقائق)|\b(rapide\w*|vite|quick\w*|short\s+visit|peu de temps)\b/,
  who: /\b(qui a (invente|cree|imagine|concu)|inventeur|inventrice|who (invented|created|made|designed)|inventor)\b|من اخترع|مخترع|من صمم|من ابتكر/,
  when: /\b(quand|en quelle annee|quelle annee|when|what year|which year)\b|متي|في اي سنه/,
  help: /^(bonjour|salut|hello|hi|hey|aide|help|merci|thanks|مرحبا|السلام عليكم|سلام|شكرا|مساعده)\b/,
};

const EN_HINTS = new Set(['that', 'for', 'of', 'with', 'and', 'in', 'kids', 'does', 'anything', 'work', 'there', 'my', 'it', 'the', 'what', 'which', 'how', 'where', 'who', 'is', 'are', 'can', 'do', 'i', 'about', 'see', 'tour', 'book', 'exhibits', 'minutes', 'when', 'museum', 'there', 'any', 'show', 'me']);
const FR_HINTS = new Set(['le', 'la', 'les', 'quelles', 'quel', 'quelle', 'des', 'est', 'ou', 'je', 'comment', 'que', 'une', 'du', 'sur', 'oeuvres', 'reserver', 'visiter', 'parlent', 'qui', 'quand', 'musee', 'en', 'il', 'y', 'a', 'peut', 'on']);

export function detectLang(q: string, fallback: GuideLang = 'fr'): GuideLang {
  if (isArabic(q)) return 'ar';
  let en = 0;
  let fr = 0;
  for (const w of normalize(q).split(' ')) {
    if (EN_HINTS.has(w)) en++;
    if (FR_HINTS.has(w)) fr++;
  }
  if (en > fr) return 'en';
  if (fr > en) return 'fr';
  return /[éèêàçùœ]/i.test(q) ? 'fr' : fallback;
}

interface Prepared {
  doc: KbDoc;
  tf: Map<string, number>;
  len: number;
  vec: Float32Array;
}

const BOOKING_WORDS = new Set(tokenize('reserver reservation reserve visite guidee guide guidees visites billet place places creneau comment ou book booking reserve tour tours guided ticket seat slot حجز احجز جولة مصحوبة تذكرة مكان موعد نحجز'));
const TIME_WORDS = new Set(tokenize('minutes minute min temps duree rapide visiter visite voir parcours time quick visit see route دقيقه دقائق وقت زيارة ازور مسار'));

export function createEngine(kb: KbIndex) {
  const prepared: Prepared[] = kb.docs.map((doc) => {
    const toks = [...tokenize(doc.title.fr), ...tokenize(doc.title.fr), ...tokenize(doc.text), ...tokenize(doc.extra)];
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    return { doc, tf, len: toks.length, vec: doc.vec ? dequantize(doc.vec) : new Float32Array(kb.dim) };
  });
  const N = prepared.length;
  const avgdl = prepared.reduce((s, p) => s + p.len, 0) / N;
  const df = new Map<string, number>();
  for (const p of prepared) for (const t of p.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t: string) => {
    const n = df.get(t) ?? 0;
    return Math.log(1 + (N - n + 0.5) / (n + 0.5));
  };
  const vocab = [...df.keys()];
  const fuzzyPool = [...new Set([...vocab, ...Object.keys(kb.lexicon), ...Object.keys(kb.hassaniya)])]
    .filter((w) => w.length >= 4)
    .map((w) => [w, trigrams(w)] as const);
  const byId = new Map(kb.docs.map((d) => [d.id, d]));

  /** Groupes de variantes : un groupe par mot de la question. */
  function expand(qTokens: string[]) {
    let usedHassaniya = false;
    const groups: Array<Map<string, number>> = [];
    for (const t of qTokens) {
      const g = new Map<string, number>();
      const add = (w: string, wt: number) => g.set(w, Math.max(g.get(w) ?? 0, wt));
      const viaLex = (w: string, wt: number) => {
        for (const x of kb.lexicon[w] ?? []) add(x, wt * 0.8);
        const h = kb.hassaniya[w];
        if (h) {
          usedHassaniya = true;
          for (const x of h) add(x, wt * 0.8);
        }
      };
      if (df.has(t)) add(t, 1);
      viaLex(t, 1);
      if (g.size === 0 && t.length >= 4) {
        // faute de frappe : mot connu le plus proche (3-grammes)
        const tg = trigrams(t);
        let best = '';
        let bs = 0;
        for (const [w, wg] of fuzzyPool) {
          const s = jaccard(tg, wg);
          if (s > bs) [best, bs] = [w, s];
        }
        if (bs >= 0.4) {
          if (df.has(best)) add(best, 0.75);
          viaLex(best, 0.75);
        }
      }
      groups.push(g);
    }
    return { groups, usedHassaniya };
  }

  function retrieve(qTokens: string[]) {
    const { groups, usedHassaniya } = expand(qTokens);
    const qVec = charVector([...qTokens, ...groups.flatMap((g) => [...g.keys()])]);
    const k1 = 1.2;
    const b = 0.75;
    const scored = prepared.map((p) => {
      let bm = 0;
      let matched = 0;
      for (const g of groups) {
        let best = 0;
        for (const [w, wt] of g) {
          const f = p.tf.get(w);
          if (!f) continue;
          const s = wt * idf(w) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * p.len) / avgdl)));
          if (s > best) best = s;
        }
        if (best > 0) matched++;
        bm += best;
      }
      let cos = 0;
      for (let i = 0; i < qVec.length; i++) cos += qVec[i] * p.vec[i];
      const coverage = groups.length ? matched / groups.length : 0;
      const prior = p.doc.type === 'room' || p.doc.type === 'tour' ? 0.8 : 1;
      const score = prior * (bm * (0.5 + 0.5 * coverage) + 2 * Math.max(0, cos));
      return { doc: p.doc, bm, cos, coverage, score };
    });
    scored.sort((a, b2) => b2.score - a.score || a.doc.id.localeCompare(b2.doc.id));
    return { scored, usedHassaniya, nGroups: groups.length };
  }

  function confidenceOf(top: { bm: number; coverage: number } | undefined, nGroups: number): Confidence {
    if (!top || nGroups === 0) return 'low';
    if (top.coverage >= 0.66 && top.bm >= 3.5) return 'high';
    if (top.coverage >= 0.5 && top.bm >= 2) return 'medium';
    if (nGroups >= 3 && top.coverage >= 0.4 && top.bm >= 4) return 'medium';
    return 'low';
  }

  const short = (s: string, simple: boolean) => {
    const first = (s.match(/^.*?[.!?؟](\s|$)/)?.[0] ?? s).trim();
    if (!simple) return first;
    if (first.length <= 90) return first;
    const cut = first.slice(0, 90);
    return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 40))}…`;
  };

  const itemOf = (d: KbDoc, L: GuideLang, simple: boolean): AnswerItem => {
    const year = d.meta.year ? ` (${d.meta.year})` : '';
    const label = d.type === 'exhibit' ? ` · ${d.meta.real ? S[L].real : S[L].fiction}` : '';
    return {
      title: `${d.meta.emoji ? `${d.meta.emoji} ` : ''}${d.title[L]}${year}`,
      url: d.url,
      detail: simple ? short(d.summary[L], true) : `${short(d.summary[L], false)}${label}`,
    };
  };

  const toSource = (d: KbDoc, score: number, L: GuideLang): Source => ({ id: d.id, title: d.title[L], url: d.url, type: d.type, score: Math.round(score * 100) / 100 });

  /** Langue : indices grammaticaux, puis mots anglais connus du lexique face au vocabulaire français. */
  function detectWithLexicon(q: string, fallback: GuideLang): GuideLang {
    const first = detectLang(q, 'fr');
    if (first !== 'fr' || /[éèêàçùœ]/i.test(q)) return first;
    let en = 0;
    let fr = 0;
    for (const t of tokenize(q)) {
      if (df.has(t)) fr++;
      else if (kb.lexicon[t]) en++;
    }
    if (en > fr) return 'en';
    const words = normalize(q).split(' ');
    if (words.some((w) => FR_HINTS.has(w))) return 'fr';
    return fr > 0 ? 'fr' : fallback;
  }

  function ask(question: string, opts: AskOptions = {}): Answer {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const L: GuideLang = opts.lang && opts.lang !== 'auto' ? opts.lang : detectWithLexicon(question, opts.uiLang ?? 'fr');
    const simple = !!opts.simple;
    const online = opts.online ?? true;
    const nq = normalize(question);
    const qTokens = tokenize(question);
    const T = S[L];
    const maxItems = simple ? 2 : 3;
    const done = (a: Omit<Answer, 'ms' | 'lang'>): Answer => ({ ...a, lang: L, ms: (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0 });

    if (!qTokens.length || (RE.help.test(nq) && qTokens.length <= 2)) {
      return done({ intent: 'help', confidence: 'high', score: 0, coverage: 0, intro: T.help, items: [], notes: [...T.examples], sources: [], hassaniya: false });
    }

    let intent: Intent = 'search';
    if (RE.booking.test(nq)) intent = 'booking';
    else if (RE.duration.test(nq)) intent = 'duration';
    else if (RE.who.test(nq)) intent = 'who';
    else if (RE.when.test(nq)) intent = 'when';

    const { scored, usedHassaniya, nGroups } = retrieve(qTokens);
    const top = scored[0];
    let confidence = confidenceOf(top, nGroups);
    const sourcesFrom = (docs: KbDoc[]) => docs.map((d) => toSource(d, scored.find((s) => s.doc.id === d.id)?.score ?? 0, L));

    if (intent === 'booking') {
      const faqDoc = byId.get('faq-reserver')!;
      const specific = qTokens.filter((t) => !BOOKING_WORDS.has(t));
      const r = specific.length ? retrieve(specific) : null;
      const tourHit = r?.scored.find((s) => s.doc.type === 'tour' && s.coverage >= 0.5 && s.bm >= 2);
      const pick = tourHit ? [tourHit.doc] : kb.docs.filter((d) => d.type === 'tour').sort((a, b) => (b.meta.slots?.length ?? 0) - (a.meta.slots?.length ?? 0)); // port : d'abord les visites qui ont des créneaux
      const items = pick.slice(0, simple ? 2 : 3).map((d) => ({ ...itemOf(d, L, simple), ...(d.meta.slots?.length ? { detail: T.slots(d.meta.slots.map((s) => s.label).join(', ')) } : {}) })); // port : pas de « Créneaux : » vide
      return done({
        intent,
        confidence: 'high',
        score: top?.score ?? 0,
        coverage: top?.coverage ?? 0,
        intro: `${T.booking} ${short(faqDoc.summary[L], simple)}`,
        items: [{ title: faqDoc.title[L], url: faqDoc.url }, ...items],
        notes: online ? [] : [T.bookingOffline],
        sources: sourcesFrom([faqDoc, ...pick]),
        hassaniya: usedHassaniya,
      });
    }

    if (intent === 'duration') {
      const m = nq.match(/(\d{1,3})/);
      const n = Math.max(5, Math.min(180, m ? parseInt(m[1], 10) : 20));
      const topical = qTokens.filter((t) => !TIME_WORDS.has(t) && !/^\d+$/.test(t));
      const tours = kb.docs.filter((d) => d.type === 'tour').sort((a, b) => (a.meta.minutes ?? 0) - (b.meta.minutes ?? 0));
      const fitting = tours.filter((d) => (d.meta.minutes ?? 999) <= n);
      const count = Math.max(2, Math.min(8, Math.floor(n / 5)));
      let picks: KbDoc[] = [];
      let topicConf: Confidence = 'high';
      if (topical.length) {
        const r = retrieve(topical);
        topicConf = confidenceOf(r.scored[0], r.nGroups);
        if (topicConf !== 'low') picks = r.scored.filter((s) => s.doc.type === 'exhibit' && s.coverage > 0).slice(0, count).map((s) => s.doc);
      }
      if (fitting.length && !picks.length) {
        const tour = fitting[fitting.length - 1];
        return done({
          intent,
          confidence: 'high',
          score: 0,
          coverage: 1,
          intro: T.durationTour(n),
          items: [itemOf(tour, L, simple)],
          notes: [],
          sources: sourcesFrom([tour]),
          hassaniya: usedHassaniya,
        });
      }
      if (!picks.length) picks = HIGHLIGHTS.slice(0, count).map((id) => byId.get(`oeuvre:${id}`)!).filter(Boolean);
      const shortest = tours[0];
      return done({
        intent,
        confidence: topical.length && topicConf === 'low' ? 'medium' : 'high',
        score: 0,
        coverage: 1,
        intro: T.duration(n),
        items: picks.map((d) => itemOf(d, L, true)),
        notes: shortest ? [T.shortestTour(shortest.title[L].replace(/^[^«“"]*[«“"]\s?|\s?[»”"]$/g, ''), shortest.meta.minutes ?? 0)] : [],
        sources: sourcesFrom([...picks, ...(shortest ? [shortest] : [])]),
        hassaniya: usedHassaniya,
      });
    }

    const closest = scored.filter((s) => s.score > 0).slice(0, 3);
    if (confidence === 'low') {
      return done({
        intent,
        confidence,
        score: top?.score ?? 0,
        coverage: top?.coverage ?? 0,
        intro: T.unsure,
        items: closest.map((s) => ({ title: s.doc.title[L], url: s.doc.url })),
        notes: [],
        sources: closest.map((s) => toSource(s.doc, s.score, L)),
        hassaniya: usedHassaniya,
      });
    }

    if ((intent === 'who' || intent === 'when') && top.doc.type === 'exhibit') {
      const d = top.doc;
      const intro = intent === 'who' ? T.who(d.title[L], d.meta.inventor ?? '?', d.meta.country ?? '?', d.meta.year ?? 0) : T.when(d.title[L], d.meta.year ?? 0);
      return done({ intent, confidence, score: top.score, coverage: top.coverage, intro, items: [itemOf(d, L, simple)], notes: [], sources: sourcesFrom([d]), hassaniya: usedHassaniya });
    }

    // recherche générale : les meilleurs résultats proches du premier
    const keep = scored.filter((s) => s.score >= top.score * 0.45 && s.coverage > 0).slice(0, maxItems);
    const intro = keep.length > 1 ? T.found : T.foundShort;
    return done({
      intent,
      confidence,
      score: top.score,
      coverage: top.coverage,
      intro,
      items: keep.map((s) => itemOf(s.doc, L, simple)),
      notes: [],
      sources: keep.map((s) => toSource(s.doc, s.score, L)),
      hassaniya: usedHassaniya,
    });
  }

  return { ask, size: N, version: kb.version };
}

export type Engine = ReturnType<typeof createEngine>;

/** Texte brut d'une réponse (lecture à voix haute, copie). */
export function answerToText(a: Answer): string {
  return [a.intro, ...a.items.map((i) => `${i.title}${i.detail ? `. ${i.detail}` : ''}`), ...a.notes].join('\n');
}
