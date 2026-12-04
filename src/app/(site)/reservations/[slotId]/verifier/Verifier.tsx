'use client';
// Ported from vallomar/src/pages/Verifier.tsx: same logic, texts and steps (source + rule, replay, decision, log).
// Changes: Next routing, the UI kit's primitives, lucide icons instead of emoji, motion follows the site's toggle.
// Added (chief's request, no rewrite of the logic): the before/after comparison shows the figure that changed and
// the trace of its cause (each anomaly with its effect), and every decision has an exportable audit line (CSV).
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, CircleCheck, Clock, Download, Play, RotateCcw, Search, TriangleAlert } from 'lucide-react';
import { Badge, Button, Card, Chip, Field, Notice, PageHeader, Table } from '@/components/ui';
import { motionOff } from '@/components/shared/AnimatedNumber';
import { TrustBadge, fmtDate, fmtLocal, plural } from '@/components/shared/Trust';
import { tourById } from '@/data/tours';
import type { Anomaly, Reservation } from '@/lib/detective';
import { MISSING_PLACES_ESTIMATE } from '@/lib/detective';
import { auditRow, toCsv, trace } from '@/lib/detective-audit';
import { actions, allSlots, slotView, startSync, useStore, type DecisionStatus, type SlotView } from '@/lib/store';
import s from '../../detective.module.css';

/** Phrase d'explication en français, construite à partir des données (jamais écrite en dur). */
export function explain(v: SlotView): string[] {
  const { report, reservations, slot } = v;
  if (!report.anomalies.length) {
    return [`Aucune anomalie : les ${reservations.length} lignes sont uniques et complètes. ${report.before.reserved} places réservées sur ${slot.capacity}, soit ${report.before.free} places libres. Le résultat affiché est fiable.`];
  }
  const byRow = new Map(reservations.map((r) => [r.row, r]));
  const lines = report.anomalies.map((a) => {
    const r = byRow.get(a.rows[0])!;
    if (a.type === 'duplicate') {
      const n = a.rows.length;
      const fois = n === 2 ? 'deux fois' : `${n} fois`;
      return a.estimated
        ? `Les réservations ${a.rows.map((x) => byRow.get(x)!.id).join(' et ')} ont le même visiteur (« ${r.visitor} »), le même horodatage et le même nombre de places : doublon probable, la ligne ${a.affectedRows.join(', ')} est écartée (${plural(-a.reservedDelta, 'place', 'places')}).`
        : `La réservation ${a.reservationId} apparaît ${fois} (lignes ${a.rows.join(' et ')} : même visiteur « ${r.visitor} », même horodatage ${fmtDate(r.createdAt)}, ${plural(r.places ?? 0, 'place', 'places')}). Elle a donc été comptée ${fois} au lieu d’une.`;
    }
    if (a.type === 'missing') {
      return `La réservation ${a.reservationId} (${r.visitor}, ligne ${a.rows[0]}) n’indique pas de nombre de places : le calcul l’a comptée pour 0. Une réservation porte au moins ${MISSING_PLACES_ESTIMATE} place : c’est une estimation minimale, à confirmer auprès du visiteur.`;
    }
    return `La réservation ${a.reservationId} (ligne ${a.rows[0]}) indique ${r.places} place(s), une valeur impossible : elle est écartée du calcul en attendant vérification.`;
  });
  const estimated = report.anomalies.some((a) => a.estimated);
  lines.push(
    `Après correction, il reste ${report.after.reserved} places réservées sur ${slot.capacity}, soit ${report.after.free} places libres${estimated ? ' (estimation)' : ''} au lieu de ${report.before.free}.`,
  );
  return lines;
}

function rowFlag(r: Reservation, anomalies: Anomaly[]) {
  for (const a of anomalies) {
    if (a.type === 'duplicate' && a.affectedRows.includes(r.row)) return { cls: s.rowDup, label: `Doublon de ${a.rows[0]} : à retirer`, flag: s.flagDup };
    if (a.type === 'duplicate' && a.rows[0] === r.row) return { cls: s.rowDup, label: 'Original (gardé)', flag: s.flagDup };
    if (a.type === 'missing' && a.rows.includes(r.row)) return { cls: s.rowMissing, label: `Valeur manquante : comptée 0, estimée ${MISSING_PLACES_ESTIMATE}`, flag: s.flagMissing };
    if (a.type === 'inconsistent' && a.rows.includes(r.row)) return { cls: s.rowMissing, label: 'Valeur incohérente : écartée', flag: s.flagMissing };
  }
  return null;
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })); // BOM: accents in Excel
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const REPLAY_STEPS = 4;
const ico = { size: 14, 'aria-hidden': true } as const;

export default function Verifier() {
  const params = useParams<{ slotId: string }>();
  const slotId = decodeURIComponent(params?.slotId ?? '');
  const slot = allSlots.find((x) => x.id === slotId);
  const { bookings, decisions } = useStore();

  const [phase, setPhase] = useState(0); // 0 = pas rejoué ; 1..4 étapes ; 4 = terminé
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<DecisionStatus | ''>('');
  const [reason, setReason] = useState('');
  const [by, setBy] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const timers = useRef<number[]>([]);
  const logRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { startSync(); }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  if (!slot) {
    return (
      <div className={s.wrap} style={{ paddingTop: 112 }}>
        <Notice tone="warn" title="Créneau introuvable."><Link href="/reservations">Retour aux réservations</Link></Notice>
      </div>
    );
  }
  const v = slotView(slot, bookings, decisions);
  const tour = tourById(slot.tourId)!;
  const { report } = v;
  const hasAnomaly = report.anomalies.length > 0;
  const sentences = explain(v);
  const slotDecisions = decisions.filter((d) => d.slotId === slot.id).slice().reverse();
  const flagged = new Set(report.anomalies.flatMap((a) => a.rows));
  const changedRows = new Set(report.anomalies.flatMap((a) => a.affectedRows));
  const dup = report.anomalies.find((a) => a.type === 'duplicate');
  const estimated = report.anomalies.some((a) => a.estimated);

  const replay = () => {
    timers.current.forEach(clearTimeout);
    if (motionOff()) { setPhase(REPLAY_STEPS); return; }
    setRunning(true);
    setPhase(1);
    timers.current = [2, 3, 4].map((p, i) =>
      window.setTimeout(() => { setPhase(p); if (p === REPLAY_STEPS) setRunning(false); }, (i + 1) * 1100),
    );
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!status) { setError('Choisissez « Accepter la correction » ou « Laisser à vérifier ».'); return; }
    if (reason.trim().length < 5) { setError('Indiquez un motif (au moins 5 caractères) : il restera visible dans le journal.'); return; }
    const d = actions.decide({
      slotId: slot.id,
      anomalyKeys: report.anomalies.map((a) => a.key),
      status,
      reason: reason.trim(),
      decidedBy: by.trim() || 'Visiteur anonyme',
      before: report.before.free,
      after: report.after.free,
    });
    setError('');
    setReason('');
    setStatus('');
    setToast(`Décision ${d.id} enregistrée : ${status === 'corrige' ? 'correction acceptée' : 'laissé à vérifier'}.`);
    window.setTimeout(() => logRef.current?.focus(), 50);
  };

  const suggestions =
    dup && !dup.estimated
      ? ['Doublon confirmé : même référence, même visiteur, même horodatage.', 'Je préfère contacter la visiteuse avant de supprimer la ligne.']
      : ['Estimation raisonnable, à confirmer plus tard.', 'Il faut d’abord contacter le visiteur.'];

  return (
    <>
      <PageHeader badge={<><Search {...ico} /> Data Detective · Peut-on faire confiance à ce résultat ?</>}
        title={<>« <em>{v.displayedFree}</em> places libres »</>}
        lead={<>Résultat affiché pour la visite guidée <strong>{tour.title}</strong>, {slot.label} (capacité {slot.capacity} places).</>}>
        <nav className={s.crumb} aria-label="Fil d’Ariane">
          <Link href="/reservations">Réservations</Link> › {tour.title}, {slot.label} › Vérifier ce résultat
        </nav>
        <p style={{ margin: 0 }}><TrustBadge v={v} /></p>
      </PageHeader>

      <div className={s.wrap}>
        <Notice tone={hasAnomaly ? 'warn' : 'ok'} title="En bref" icon={hasAnomaly ? <TriangleAlert size={18} /> : <CircleCheck size={18} />}>
          {hasAnomaly ? (
            <>
              Le chiffre initial <strong>{report.before.free}</strong> est faux de <strong>{plural(Math.abs(report.delta), 'place', 'places')}</strong> :{' '}
              {dup && !dup.estimated ? <>la réservation <strong>{dup.reservationId}</strong> a été comptée deux fois.</> : <>une donnée est {report.anomalies[0].type === 'missing' ? 'manquante' : 'incohérente'}.</>}{' '}
              Après correction, il {report.after.free > 1 ? 'devrait y avoir' : 'devrait rester'} <strong>{report.after.free} places libres</strong>
              {estimated ? ' (estimation)' : ''}.
            </>
          ) : sentences[0]}
        </Notice>

        {/* (a) Source et règle */}
        <Card className={s.panel} role="region" aria-labelledby="s1">
          <h2 id="s1"><span className={s.stepNum} aria-hidden="true">1</span> D’où vient ce chiffre ?</h2>
          <p style={{ margin: 0 }}>Règle de calcul utilisée par la billetterie :</p>
          <p className={s.formula}>
            places libres = capacité − somme des places réservées<br />
            <span style={{ paddingInlineStart: '7.2em' }}>= {slot.capacity}</span> − {report.before.reserved} = <strong>{report.before.free}</strong>
          </p>
          <p style={{ margin: 0 }}>Données sources : les {v.reservations.length} lignes de réservation enregistrées pour ce créneau. Les lignes signalées sont surlignées <strong>et</strong> marquées d’un texte dans la colonne « Contrôle ».</p>
          <Table caption={`Réservations du créneau ${slot.id} (${tour.title}, ${slot.label})`}>
            <thead>
              <tr>
                <th scope="col">Ligne</th>
                <th scope="col">Référence</th>
                <th scope="col">Visiteur</th>
                <th scope="col" className={s.num}>Places</th>
                <th scope="col">Horodatage</th>
                <th scope="col">Contrôle</th>
              </tr>
            </thead>
            <tbody>
              {v.reservations.map((r) => {
                const f = rowFlag(r, report.anomalies);
                const show = f && (phase >= 2 || phase === 0);
                const isNew = r.row.startsWith('V');
                return (
                  <tr key={r.row} className={show ? f!.cls : isNew ? s.rowNew : ''}>
                    <td>{r.row}</td>
                    <td>{r.id}</td>
                    <td>{r.visitor}</td>
                    <td className={s.num}>{show && changedRows.has(r.row) ? <span className={s.cell}>{r.places ?? <em>vide</em>}</span> : r.places ?? <em>vide</em>}</td>
                    <td>{fmtDate(r.createdAt)}</td>
                    <td>
                      {show ? <span className={`${s.flag} ${f!.flag}`}><TriangleAlert aria-hidden="true" /> {f!.label}</span>
                        : flagged.has(r.row) ? '…'
                        : isNew ? <span className={s.okMark}><CircleCheck aria-hidden="true" /> Ajoutée par un visiteur</span>
                        : <span className={s.okMark}><CircleCheck aria-hidden="true" /> OK</span>}
                    </td>
                  </tr>
                );
              })}
              <tr className={s.total}>
                <td colSpan={3}>Total compté par le calcul affiché</td>
                <td className={s.num}>{report.before.reserved}</td>
                <td colSpan={2}>→ {slot.capacity} − {report.before.reserved} = {report.before.free} places libres</td>
              </tr>
            </tbody>
          </Table>
        </Card>

        {/* (b) Rejouer */}
        <Card className={s.panel} role="region" aria-labelledby="s2">
          <h2 id="s2"><span className={s.stepNum} aria-hidden="true">2</span> Rejouer le cas et comparer</h2>
          <p style={{ margin: 0 }}>Le contrôle relit chaque ligne, cherche les doublons (même référence, ou même visiteur au même instant), les valeurs manquantes et les valeurs impossibles, puis recalcule avec la même règle.</p>
          <div><Button onClick={replay} disabled={running} aria-describedby="replay-live"><Play aria-hidden="true" /> {phase === 0 ? 'Rejouer le cas' : 'Rejouer encore'}</Button></div>
          <ol className={s.steps} aria-label="Étapes du contrôle">
            <li className={phase >= 1 || phase === 0 ? s.on : ''}><span><strong>Résultat initial :</strong> {slot.capacity} − {report.before.reserved} = {report.before.free} places libres.</span></li>
            <li className={phase >= 2 || phase === 0 ? s.on : ''}><span><strong>Détection :</strong> {hasAnomaly ? `${plural(report.anomalies.length, 'anomalie trouvée', 'anomalies trouvées')} (${report.anomalies.map((a) => (a.type === 'duplicate' ? `doublon ${a.reservationId}` : a.type === 'missing' ? `valeur manquante ${a.reservationId}` : `valeur incohérente ${a.reservationId}`)).join(', ')}).` : 'aucune anomalie.'}</span></li>
            <li className={phase >= 3 || phase === 0 ? s.on : ''}><span><strong>Recalcul :</strong> {report.before.reserved} {report.after.reserved >= report.before.reserved ? '+' : '−'} {Math.abs(report.after.reserved - report.before.reserved)} = {report.after.reserved} places réservées, puis {slot.capacity} − {report.after.reserved} = {report.after.free}.</span></li>
            <li className={phase >= 4 || phase === 0 ? s.on : ''}><span><strong>Résultat estimé après correction :</strong> {report.after.free} places libres.</span></li>
          </ol>
          <p id="replay-live" className="sr-only" aria-live="polite">
            {phase === REPLAY_STEPS ? `Contrôle rejoué : avant ${report.before.free}, après correction ${report.after.free}, écart ${report.delta >= 0 ? '+' : ''}${report.delta}.` : ''}
          </p>

          <div className={s.compare} role="group" aria-label="Comparaison avant et après correction">
            <div className={`${s.side} ${s.before} ${hasAnomaly ? '' : s.same}`}>
              <span className={s.cap}>Avant (affiché)</span>
              <span className={s.big}>{report.before.free}</span>
              <span>{report.before.reserved} réservées / {slot.capacity}</span>
            </div>
            <div className={s.mid} aria-label={`écart ${report.delta >= 0 ? '+' : ''}${report.delta}`}>
              <small>écart</small>{report.delta >= 0 ? '+' : ''}{report.delta}<span aria-hidden="true">→</span>
            </div>
            <div className={`${s.side} ${s.after}`}>
              <span className={s.cap}>Après correction{estimated ? ' (estimé)' : ''}</span>
              <span className={s.big}>{report.after.free}</span>
              <span>{report.after.reserved} réservées / {slot.capacity}</span>
            </div>
          </div>
          {hasAnomaly && (
            <div>
              <p style={{ margin: '0 0 6px', fontWeight: 600 }}>Trace : d’où vient l’écart</p>
              <ul className={s.trace}>
                {report.anomalies.map((a) => (
                  <li key={a.key}>
                    <b className={a.reservedDelta < 0 ? s.minus : s.plus}>{a.reservedDelta > 0 ? '+' : '−'}{plural(Math.abs(a.reservedDelta), 'place réservée', 'places réservées')}</b>
                    <span>{trace(a)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>{sentences.map((t, i) => <p key={i} style={{ margin: i === sentences.length - 1 ? 0 : '0 0 8px' }}>{t}</p>)}</div>
        </Card>

        {/* (c) Décision */}
        <Card className={s.panel} role="region" aria-labelledby="s3">
          <h2 id="s3"><span className={s.stepNum} aria-hidden="true">3</span> Votre décision</h2>
          {hasAnomaly ? (
            <form onSubmit={submit} noValidate className={s.panel}>
              <fieldset className={s.plain}>
                <legend>Que faire de cette anomalie ?</legend>
                <div className={s.choices}>
                  <Button variant="secondary" className={s.choice} aria-pressed={status === 'corrige'} onClick={() => setStatus('corrige')}>
                    <CircleCheck aria-hidden="true" /> Accepter la correction ({report.after.free} places)
                  </Button>
                  <Button variant="secondary" className={s.choice} aria-pressed={status === 'a-verifier'} onClick={() => setStatus('a-verifier')}>
                    <Clock aria-hidden="true" /> Laisser « à vérifier » ({report.before.free} places)
                  </Button>
                </div>
              </fieldset>
              <Field id="reason" label="Motif (obligatoire, restera visible)" multiline value={reason} onChange={(e) => setReason(e.target.value)} maxLength={240}
                aria-invalid={!!error && reason.trim().length < 5} hint="Suggestions :" />
              <div className={s.row}>
                {suggestions.map((x) => <Chip key={x} aria-pressed={reason === x} onClick={() => setReason(x)}>{x}</Chip>)}
              </div>
              <Field id="by" label="Décidé par (facultatif, un pseudonyme suffit)" value={by} onChange={(e) => setBy(e.target.value)} maxLength={30} placeholder="Visiteur anonyme" autoComplete="off" />
              {error && <p className={s.error} role="alert">{error}</p>}
              <div><Button type="submit">Enregistrer la décision</Button></div>
            </form>
          ) : (
            <p style={{ margin: 0 }}>Rien à décider : aucune anomalie n’a été trouvée pour ce créneau. Pour voir le contrôle en action, ouvrez le <Link href="/reservations/S-2030-SAM-14/verifier">créneau de démonstration</Link>.</p>
          )}
        </Card>

        {/* Journal */}
        <Card className={s.panel} role="region" aria-labelledby="s4">
          <h2 id="s4" ref={logRef} tabIndex={-1}><span className={s.stepNum} aria-hidden="true">4</span> Journal des décisions</h2>
          <p className={s.muted}>Les données brutes ne sont jamais modifiées : la correction s’applique par-dessus, et chaque décision reste tracée (qui, quand, quoi, pourquoi). Le journal est conservé dans ce navigateur, même après rechargement.</p>
          {slotDecisions.length === 0 ? (
            <p style={{ margin: 0 }}>Aucune décision pour l’instant.</p>
          ) : (
            <>
              <ol className={s.log} reversed>
                {slotDecisions.map((d) => {
                  const current = v.decision?.id === d.id;
                  return (
                    <li key={d.id} className={current ? s.current : ''}>
                      <div className={s.logHead}>
                        <strong>{d.id}</strong>
                        <Badge tone={d.status === 'corrige' ? 'ok' : 'warn'}>
                          {d.status === 'corrige' ? <CircleCheck {...ico} /> : <Clock {...ico} />} {d.status === 'corrige' ? 'Corrigé' : 'À vérifier'}
                        </Badge>
                        <time dateTime={d.at}>{fmtLocal(d.at)}</time>
                        <span>par {d.decidedBy}</span>
                        {current ? <span style={{ color: 'var(--ui-accent)', fontWeight: 700 }}>· décision en vigueur</span> : <span>· remplacée</span>}
                      </div>
                      <p style={{ margin: 0 }}>Motif : <q>{d.reason}</q></p>
                      <p className={s.muted} style={{ fontSize: 14 }}>
                        Résultat avant : {d.before} · après correction : {d.after} · valeur retenue à l’affichage : <strong>{d.status === 'corrige' ? d.after : d.before}</strong>
                      </p>
                      <p className={s.audit} aria-label="Ligne d’audit">{auditRow(d).join(' · ')}</p>
                    </li>
                  );
                })}
              </ol>
              <div>
                <Button variant="secondary" onClick={() => download(`audit-${slot.id}.csv`, toCsv(slotDecisions.slice().reverse()))}>
                  <Download aria-hidden="true" /> Exporter le journal (CSV)
                </Button>
              </div>
            </>
          )}
          <div className={s.row}>
            <Button variant="ghost" href={`/reservations#${slot.id}`}><ArrowLeft aria-hidden="true" /> Voir le chiffre sur la page Réservations</Button>
            <Button variant="ghost" onClick={() => { actions.resetDemo(); setPhase(0); setToast('Démo réinitialisée : données d’origine restaurées, journal vidé.'); }}>
              <RotateCcw aria-hidden="true" /> Réinitialiser la démo
            </Button>
          </div>
        </Card>

        <p className={s.muted}>
          Autres créneaux : {allSlots.filter((x) => x.id !== slot.id).map((x, i) => (
            <span key={x.id}>{i > 0 && ' · '}<Link href={`/reservations/${x.id}/verifier`}>{tourById(x.tourId)!.title}, {x.label}{x.demo === 'missing' ? ' (valeur manquante)' : ''}</Link></span>
          ))}
        </p>
      </div>

      {toast && <div className={s.toast} role="status">{toast}</div>}
    </>
  );
}
