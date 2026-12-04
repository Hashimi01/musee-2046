export type GuideLang = 'fr' | 'en' | 'ar';
export type L10n = Record<GuideLang, string>;

export interface KbDoc {
  id: string;
  type: 'exhibit' | 'room' | 'tour' | 'faq';
  url: string;
  title: L10n;
  summary: L10n;
  /** texte français complet (recherche + extraits) */
  text: string;
  /** titres et résumés EN/AR indexés pour la recherche multilingue */
  extra: string;
  meta: {
    year?: number;
    room?: string;
    roomName?: L10n;
    real?: boolean;
    inventor?: string;
    country?: string;
    impact?: string;
    emoji?: string;
    minutes?: number;
    exhibits?: string[];
    slots?: Array<{ id: string; label: string; capacity: number }>;
  };
  /** vecteur 3-grammes quantifié (int8, base64) */
  vec?: string;
}

export interface KbIndex {
  version: string;
  dim: number;
  docs: KbDoc[];
  lexicon: Record<string, string[]>;
  hassaniya: Record<string, string[]>;
}
