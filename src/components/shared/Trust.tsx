// Ported from vallomar/src/components/Trust.tsx. Same exports and texts; the badge is the UI kit's Badge and the
// ✓ ⚠ ⏳ symbols are lucide icons (kit rule: no emoji).
import { CircleCheck, Clock, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui';
import type { SlotView } from '@/lib/store';

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'UTC' }).format(new Date(iso)) + ' UTC';

export const fmtLocal = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

const ico = { size: 14, 'aria-hidden': true, style: { verticalAlign: '-2px' } } as const;

export function TrustBadge({ v }: { v: SlotView }) {
  switch (v.status) {
    case 'ok':
      return <Badge tone="ok"><CircleCheck {...ico} /> Vérifié : aucune anomalie</Badge>;
    case 'anomalie':
      return <Badge tone="danger"><TriangleAlert {...ico} /> Anomalie détectée, non vérifiée</Badge>;
    case 'a-verifier':
      return <Badge tone="warn"><Clock {...ico} /> À vérifier</Badge>;
    case 'corrige':
      return <Badge tone="ok"><CircleCheck {...ico} /> Corrigé (affichait {v.report.before.free})</Badge>;
  }
}

export const plural = (n: number, one: string, many: string) => `${n} ${Math.abs(n) > 1 ? many : one}`;
