'use client';
// Ported from vallomar/src/pages/Reservations.tsx: same logic, texts and behaviour. Changes: Next routing,
// the UI kit's primitives (Card, Button, Field, Notice, Badge), lucide icons instead of emoji, our tours.
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Bot, RotateCcw, Search, Ticket } from 'lucide-react';
import { Button, Card, Field, Grid, Notice, PageHeader } from '@/components/ui';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { TrustBadge, plural } from '@/components/shared/Trust';
import { tours, tourById } from '@/data/tours';
import { DEMO_SLOT_ID, type Slot } from '@/data/slots';
import { actions, allSlots, slotView, startSync, useStore, MAX_PLACES_PER_BOOKING } from '@/lib/store';
import { startNetworkStatus, useOffline } from '@/lib/offline';
import s from './detective.module.css';

/** «Découvrir le parcours»: our tours are the whole walk (home) or one room. */
export const tourHref = (id: string) => (id.startsWith('salle-') ? `/salles/${id.slice(6)}` : '/');

function SlotCard({ slot }: { slot: Slot }) {
  const { bookings, decisions, lastMcpBookingAt } = useStore();
  const v = slotView(slot, bookings, decisions);
  const [name, setName] = useState('');
  const [places, setPlaces] = useState(1);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const { online } = useOffline();
  const max = Math.max(0, Math.min(MAX_PLACES_PER_BOOKING, v.displayedFree));
  const tour = tourById(slot.tourId)!;
  const uid = slot.id;
  const fromAi = bookings.filter((b) => b.slotId === slot.id);
  const lastAi = fromAi.at(-1);

  // une réservation arrivée par le serveur MCP fait « pulser » la carte concernée
  useEffect(() => {
    if (!lastMcpBookingAt || !lastAi || Date.now() - Date.parse(lastAi.createdAt) > 15000) return;
    // (port: setState from timers, not synchronously in the effect: app lint rule)
    const on = window.setTimeout(() => setFlash(true), 0);
    const id = window.setTimeout(() => setFlash(false), 1800);
    return () => { clearTimeout(on); clearTimeout(id); };
  }, [lastMcpBookingAt, lastAi]);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!name.trim()) { setErr('Indiquez un prénom ou un pseudonyme.'); setMsg(''); return; }
    if (places < 1 || places > max) { setErr(`Choisissez entre 1 et ${max} place(s).`); setMsg(''); return; }
    setBusy(true);
    const out = await actions.addBooking(slot.id, name, places);
    setBusy(false);
    if (!out.ok) { setErr(out.error); setMsg(''); return; }
    const r = out.reservation;
    setErr('');
    setMsg(`Réservation ${r.id} enregistrée : ${plural(places, 'place', 'places')} pour ${r.visitor}. Bonne visite !`);
    setName('');
    setPlaces(1);
  };

  const pct = Math.round((1 - v.displayedFree / slot.capacity) * 100);
  const needsCheck = v.status === 'anomalie' || v.status === 'a-verifier';

  return (
    <Card className={`${s.slot} ${slot.demo === 'duplicate' ? s.demo : ''} ${flash ? s.flash : ''}`} aria-labelledby={`t-${uid}`} id={uid} role="article">
      {slot.demo === 'duplicate' && <p className={s.eyebrow}><Search size={14} aria-hidden="true" /> Créneau de démonstration Data Detective</p>}
      <h3 id={`t-${uid}`}>{tour.title}, {slot.label}</h3>
      <p className={s.free} aria-live="polite">
        <AnimatedNumber value={v.displayedFree} /> <small>places libres sur {slot.capacity}</small>
      </p>
      <div className={s.meter} aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
      <div className={s.row}>
        <TrustBadge v={v} />
        {fromAi.length > 0 && <span className={s.source}><Ticket aria-hidden="true" /> {fromAi.length} nouvelle(s) réservation(s)</span>}
      </div>
      {v.decision && (
        <p className={s.note}>Décision {v.decision.id} : <q>{v.decision.reason}</q> ({v.decision.decidedBy})</p>
      )}
      <Button variant={needsCheck ? 'primary' : 'ghost'} href={`/reservations/${slot.id}/verifier`}>
        <Search aria-hidden="true" /> Vérifier ce résultat
        <span className="sr-only"> : {v.displayedFree} places libres, {tour.title}, {slot.label}</span>
      </Button>
      <form onSubmit={submit} noValidate aria-label={`Réserver : ${tour.title}, ${slot.label}`} className={s.form}>
        <div className={s.formRow}>
          <Field id={`n-${uid}`} label="Prénom ou pseudonyme" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="off"
            aria-invalid={!!err && !name.trim()} />
          <label className={s.label} htmlFor={`p-${uid}`}>Places
            <select className={s.select} id={`p-${uid}`} value={places} onChange={(e) => setPlaces(+e.target.value)} disabled={max === 0}>
              {Array.from({ length: Math.max(max, 1) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <Button type="submit" disabled={max === 0 || busy || !online}>
          {!online ? 'Indisponible hors ligne' : max === 0 ? 'Complet' : busy ? 'Réservation…' : 'Réserver'}
        </Button>
        {err && <p className={s.error} id={`e-${uid}`} role="alert">{err}</p>}
        {msg && <p role="status" className={s.status}>{msg}</p>}
      </form>
    </Card>
  );
}

export default function Reservations() {
  const { bookings, decisions, sync } = useStore();
  const [resetMsg, setResetMsg] = useState('');
  const { online } = useOffline();
  useEffect(() => { startSync(); startNetworkStatus(); }, []);
  const demo = slotView(allSlots.find((x) => x.id === DEMO_SLOT_ID)!, bookings, decisions);
  return (
    <>
      <PageHeader badge="Billetterie · gratuite et sans compte" title={<>Réserver une <em>visite guidée</em></>}
        lead="Choisissez un créneau. Chaque visite a un nombre de places limité. Et chaque nombre affiché ici peut être vérifié : cliquez sur « Vérifier ce résultat » pour voir d’où il vient." />
      <div className={s.wrap}>
        <div className={s.row}>
          <span className={`${s.sync} ${sync === 'live' ? s.live : ''}`} title="Les places sont partagées avec le serveur MCP">
            <span className={s.pulse} aria-hidden="true" />
            {sync === 'live' ? 'Places en direct, partagées avec les IA' : sync === 'connecting' ? 'Connexion au serveur…' : 'Mode hors ligne : réservations gardées dans ce navigateur'}
          </span>
          <Link href="/mcp" className={s.source}><Bot aria-hidden="true" /> Une IA peut aussi réserver ici : voir le Concierge IA</Link>
        </div>

        {!online && (
          <Notice tone="warn" title="Réservation indisponible hors ligne.">
            La réservation a besoin d’Internet : rien n’est mis en attente ni envoyé plus tard. Le <Link href="/assistant">guide du musée</Link> reste disponible sans connexion.
          </Notice>
        )}

        <Card tone="accent" role="complementary" aria-labelledby="dd-hint">
          <div className={s.panel}>
            <p id="dd-hint" className={s.eyebrow}><Search size={16} aria-hidden="true" /> Mode démo jury · Data Detective</p>
            <p style={{ margin: 0 }}>Le créneau « {tourById(demo.slot.tourId)!.title}, {demo.slot.label} » affiche {demo.displayedFree} places libres. Est-ce juste ? Cliquez sur « Vérifier ce résultat ».</p>
            <div className={s.row}>
              <Button href={`/reservations/${DEMO_SLOT_ID}/verifier`}>Vérifier les {demo.displayedFree} places libres</Button>
              <Button variant="ghost" onClick={() => { actions.resetDemo(); setResetMsg('Démo réinitialisée : données d’origine restaurées, journal vidé.'); }}>
                <RotateCcw aria-hidden="true" /> Réinitialiser la démo
              </Button>
            </div>
            {resetMsg && <p role="status" className={s.status}>{resetMsg}</p>}
          </div>
        </Card>

        {tours.filter((t) => allSlots.some((x) => x.tourId === t.id)).map((t) => (
          <section key={t.id} className={s.panel} aria-labelledby={`sec-${t.id}`}>
            <h2 id={`sec-${t.id}`} className={s.slotsTitle}>{t.title}</h2>
            <p className={s.muted}>{t.duration} · {t.audience} · <Link href={tourHref(t.id)}>Découvrir le parcours</Link></p>
            <Grid>
              {allSlots.filter((x) => x.tourId === t.id).map((x) => <SlotCard key={x.id} slot={x} />)}
            </Grid>
          </section>
        ))}
      </div>
    </>
  );
}
