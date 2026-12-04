/**
 * Normalisation et découpage du texte, partagés par le build de la base (Node)
 * et par le guide (navigateur). Aucune dépendance.
 */

const AR_DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // accents latins
    .normalize('NFC')
    .replace(AR_DIACRITICS, '') // harakat + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/['’`]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const AR_PREFIXES = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال'];

function stemArabic(w: string): string {
  let t = w;
  for (const p of AR_PREFIXES) {
    if (t.startsWith(p) && t.length - p.length >= 2) {
      t = t.slice(p.length);
      break;
    }
  }
  if (t.length > 4 && t.startsWith('و')) t = t.slice(1);
  if (t.length > 4 && (t.endsWith('ات') || t.endsWith('ون') || t.endsWith('ين'))) t = t.slice(0, -2);
  if (t.length > 3 && t.endsWith('ه')) t = t.slice(0, -1);
  return t;
}

function stemLatin(w: string): string {
  let t = w;
  if (t.length > 3 && (t.endsWith('s') || t.endsWith('x'))) t = t.slice(0, -1);
  if (t.length > 4 && t.endsWith('e')) t = t.slice(0, -1);
  return t;
}

export const isArabic = (s: string) => /[؀-ۿ]/.test(s);

export function stem(w: string): string {
  return isArabic(w) ? stemArabic(w) : stemLatin(w);
}

const STOP = new Set(
  (
    // FR
    'le la les l un une des du de d et ou a au aux en dans sur pour par avec sans ce cet cette ces se sa son ses leur leurs ' +
    'qui que quoi quel quelle quels quelles qu est sont etre ont avoir je tu il elle on nous vous ils elles me te moi toi ' +
    'y ne pas plus tres comment combien pourquoi parle parlent parler peut peux puis veux voudrais faire fait il quand ' +
    'voir montre montrez donne dis dit ici la-bas tout tous toute toutes bien aussi mais donc alors c s n j m t vos votre mon ma mes ' +
    // EN
    'the a an of to in on for by with without and or is are be was were do does did what which who whom how why when where ' +
    'about tell show me my i you your we our can could would should please it its this that these those there any some from at as into ' +
    // AR (forme normalisée)
    'في من الي الى علي على عن ما ماذا هل كيف كم اين لماذا متى اي هذا هذه ذلك تلك هو هي هم انا انت نحن مع او ثم ان قد لا لم لن كل ' +
    'oeuvre oeuvres exhibit exhibits invention inventions objet objets piece pieces aide aident aider help helps anything something thing quelque chose chose musee museum متحف المتحف ' +
    'معروض معروضات المعروضات اختراع اختراعات ' +
    'التي الذي اريد اعرف عندي يمكن يمكنني ممكن اعطني اخبرني ارني تتحدث تتكلم يتحدث يتكلم عنها عنه'
  )
    .split(/\s+/)
    .map((w) => normalize(w))
    .filter(Boolean),
);

/** Jetons « de contenu » : normalisés, sans mots vides, racinisés. */
export function tokenize(input: string): string[] {
  const out: string[] = [];
  for (const raw of normalize(input).split(' ')) {
    if (!raw || STOP.has(raw)) continue;
    if (raw.length < 2 && !/\d/.test(raw)) continue;
    const s = stem(raw);
    if (STOP.has(s)) continue;
    out.push(s);
  }
  return out;
}

/** Vecteur « hashed char n-grams » (3-grammes), dimension fixe, normalisé L2, quantifié en int8. */
export const VEC_DIM = 256;

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function charVector(tokens: string[]): Float32Array {
  const v = new Float32Array(VEC_DIM);
  for (const t of tokens) {
    const w = ` ${t} `;
    for (let i = 0; i + 3 <= w.length; i++) {
      const h = fnv1a(w.slice(i, i + 3));
      v[h % VEC_DIM] += h & 0x100 ? 1 : -1;
    }
  }
  let n = 0;
  for (let i = 0; i < VEC_DIM; i++) n += v[i] * v[i];
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < VEC_DIM; i++) v[i] /= n;
  return v;
}

export function quantize(v: Float32Array): string {
  const bytes = new Uint8Array(v.length);
  for (let i = 0; i < v.length; i++) bytes[i] = Math.max(-127, Math.min(127, Math.round(v[i] * 127))) & 0xff;
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function dequantize(b64: string): Float32Array {
  const bin = atob(b64);
  const v = new Float32Array(bin.length);
  let n = 0;
  for (let i = 0; i < bin.length; i++) {
    const x = (bin.charCodeAt(i) << 24) >> 24; // int8 signé
    v[i] = x;
    n += x * x;
  }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}

/** Trigrammes d'un mot, pour la tolérance aux fautes de frappe. */
export function trigrams(w: string): Set<string> {
  const s = ` ${w} `;
  const out = new Set<string>();
  for (let i = 0; i + 3 <= s.length; i++) out.add(s.slice(i, i + 3));
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
}
