// Added to the vallomar port (chief's request): one exportable audit line per Data Detective decision
// (who, when, what, why, and its effect on the displayed number). Pure, no React: tested in detective-port.test.ts.
import type { Anomaly } from './detective';
import { MISSING_PLACES_ESTIMATE } from './detective';
import type { Decision } from './slots-logic';

export const AUDIT_COLUMNS = ['decision', 'horodatage_utc', 'creneau', 'statut', 'decide_par', 'motif', 'avant', 'apres', 'valeur_affichee', 'anomalies'] as const;

export function auditRow(d: Decision): string[] {
  return [d.id, d.at, d.slotId, d.status === 'corrige' ? 'correction acceptée' : 'laissé à vérifier', d.decidedBy, d.reason,
    String(d.before), String(d.after), String(d.status === 'corrige' ? d.after : d.before), d.anomalyKeys.join(' ')];
}

const csvCell = (x: string) => (/[;"\r\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);

/** CSV with «;» (French spreadsheets), one header line, one line per decision, oldest first. */
export const toCsv = (ds: Decision[]) => [AUDIT_COLUMNS.join(';'), ...ds.map((d) => auditRow(d).map(csvCell).join(';'))].join('\r\n');

/** The cause of a change, with its effect on the reserved places (the trace under the before/after comparison). */
export function trace(a: Anomaly): string {
  if (a.type === 'duplicate') return `${a.reservationId} comptée ${a.rows.length > 2 ? `${a.rows.length} fois` : 'deux fois'} (ligne ${a.affectedRows.join(', ')} retirée)${a.estimated ? ', doublon probable' : ''}`;
  if (a.type === 'missing') return `${a.reservationId} sans nombre de places (ligne ${a.rows[0]}) : comptée 0, estimée ${MISSING_PLACES_ESTIMATE}`;
  return `${a.reservationId} : valeur impossible (ligne ${a.rows[0]}), écartée`;
}
