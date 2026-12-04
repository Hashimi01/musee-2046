'use client';
// Réserver (ported from vallomar/src/pages/Reservations.tsx, same store, data and Data Detective logic).
// Testers' request: booking FIRST (visite → jour → nombre → a button with the context → recap → confirm),
// Data Detective in a clearly marked secondary panel, collapsed by default; after a booking, «Continuer la
// visite» and «Retour au plan». UI kit primitives, lucide icons, no emoji.
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Bot, Check, Minus, Plus, RotateCcw, Search, Ticket } from 'lucide-react';
import { Button, Card, Field, Notice, PageHeader } from '@/components/ui';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { TrustBadge, plural } from '@/components/shared/Trust';
import { tours, tourById } from '@/data/tours';
import { DEMO_SLOT_ID, type Slot } from '@/data/slots';
import { actions, allSlots, slotView, startSync, useStore, MAX_PLACES_PER_BOOKING } from '@/lib/store';
import { startNetworkStatus, useOffline } from '@/lib/offline';
import s from './detective.module.css';

const bookableTours = tours.filter((t) => allSlots.some((x) => x.tourId === t.id));
const personnes = (n: number) => plural(n, 'personne', 'personnes');

type Done = { ref: string; visitor: string; places: number; slot: Slot };

/** Roving tabindex for a radiogroup of buttons: one Tab stop per group, arrow keys move and select. */
function onRadioKeys(ev: KeyboardEvent<HTMLDivElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
  if (!step) return;
  const radios = [...ev.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)')];
  const i = radios.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0 || radios.length === 0) return;
  ev.preventDefault();
  const next = radios[(i + step + radios.length) % radios.length];
  next.focus();
  next.click();
}

/** Demo data are shared: after this long with no new booking or decision, they go back to the original state. */
const IDLE_RESET_MS = 15 * 60_000;

/** The booking itself: one visit, one slot, a number of people, a first name; then a recap, then confirm. */
function Booking() {
  const { bookings, decisions } = useStore();
  const { online } = useOffline();
  const [tourId, setTourId] = useState(bookableTours[0]?.id ?? '');
  const [slotId, setSlotId] = useState('');
  const [places, setPlaces] = useState(1);
  const [name, setName] = useState('');
  const [step, setStep] = useState<'choose' | 'recap'>('choose');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<Done | null>(null);

  const tourSlots = allSlots.filter((x) => x.tourId === tourId);
  // round 2: the first free slot is preselected until the visitor picks one
  const firstFree = tourSlots.find((x) => slotView(x, bookings, decisions).displayedFree > 0);
  const slot = tourSlots.find((x) => x.id === slotId) ?? firstFree;
  const v = slot ? slotView(slot, bookings, decisions) : null;
  const max = v ? Math.max(0, Math.min(MAX_PLACES_PER_BOOKING, v.displayedFree)) : MAX_PLACES_PER_BOOKING;
  const n = Math.min(places, Math.max(max, 1));
  const tour = tourById(tourId);

  const pickTour = (id: string) => { setTourId(id); setSlotId(''); setErr(''); };
  const toRecap = (ev: FormEvent) => {
    ev.preventDefault();
    if (!slot) { setErr('Choisissez un jour et une heure.'); return; }
    if (!name.trim()) { setErr('Indiquez un prénom ou un pseudonyme.'); return; }
    if (n < 1 || n > max) { setErr(`Choisissez entre 1 et ${max} place(s).`); return; }
    setErr('');
    setStep('recap');
  };
  const confirm = async () => {
    if (!slot) return;
    setBusy(true);
    const out = await actions.addBooking(slot.id, name, n);
    setBusy(false);
    if (!out.ok) { setErr(out.error); setStep('choose'); return; }
    setDone({ ref: out.reservation.id, visitor: out.reservation.visitor, places: n, slot });
    setName(''); setPlaces(1); setSlotId(''); setStep('choose');
  };

  if (done) {
    return (
      <Card tone="accent" className={s.panel} role="region" aria-labelledby="ok-title">
        <p className={s.okTitle} id="ok-title" role="status"><Check aria-hidden="true" /> Réservation {done.ref} confirmée</p>
        <p style={{ margin: 0 }}>
          {tourById(done.slot.tourId)?.title}, {done.slot.label} : {personnes(done.places)}, au nom de {done.visitor}. Bonne visite !
        </p>
        <div className={s.row}>
          <Button href="/?retour=1#w-billetterie">Continuer la visite</Button>
          <Button variant="ghost" href="/#carte">Retour au plan</Button>
          <Button variant="ghost" onClick={() => setDone(null)}>Faire une autre réservation</Button>
        </div>
      </Card>
    );
  }

  return (
    <Card tone="accent" role="region" aria-labelledby="book-title">
      {step === 'choose' ? (
        <form onSubmit={toRecap} noValidate className={s.panel}>
          <h2 id="book-title" className={s.slotsTitle}>Réserver une visite</h2>

          <fieldset className={s.plain}>
            <legend><span className={s.stepNum} aria-hidden="true">1</span> Choisir une visite</legend>
            <div className={s.choices} role="radiogroup" aria-label="Visite" onKeyDown={onRadioKeys}>
              {bookableTours.map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={t.id === tourId} tabIndex={t.id === tourId ? 0 : -1}
                  className={s.option} onClick={() => pickTour(t.id)}>
                  <b>{t.title}</b>
                  <span>{t.duration} · {t.audience}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className={s.plain}>
            <legend><span className={s.stepNum} aria-hidden="true">2</span> Jour et heure</legend>
            <div className={s.choices} role="radiogroup" aria-label="Jour et heure" onKeyDown={onRadioKeys}>
              {tourSlots.map((x) => {
                const xv = slotView(x, bookings, decisions);
                const full = xv.displayedFree <= 0;
                const on = x.id === slot?.id;
                return (
                  <button key={x.id} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} disabled={full} className={s.option}
                    onClick={() => { setSlotId(x.id); setErr(''); }}>
                    <b>{x.label}</b>
                    <span>{full ? 'Complet' : `${xv.displayedFree} places libres`}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className={s.plain}>
            <legend><span className={s.stepNum} aria-hidden="true">3</span> Nombre de personnes</legend>
            <div className={s.stepper}>
              <Button variant="secondary" aria-label="Une personne de moins" disabled={n <= 1} onClick={() => setPlaces(Math.max(1, n - 1))}><Minus aria-hidden="true" /></Button>
              <output aria-live="polite" className={s.count}>{personnes(n)}</output>
              <Button variant="secondary" aria-label="Une personne de plus" disabled={n >= max} onClick={() => setPlaces(Math.min(max, n + 1))}><Plus aria-hidden="true" /></Button>
              <span className={s.note}>{MAX_PLACES_PER_BOOKING} au plus par réservation</span>
            </div>
          </fieldset>

          <Field id="visitor" label="Prénom ou pseudonyme" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="off"
            aria-invalid={!!err && !name.trim()} />

          {err && <p className={s.error} role="alert">{err}</p>}
          {slot && online && <p className={s.note} aria-live="polite">Votre choix : {tour?.title}, {slot.label} · {personnes(n)}</p>}
          <div>
            <Button type="submit" disabled={!online || !slot || max === 0}>
              {!online ? 'Indisponible hors ligne' : slot ? 'Continuer vers le récapitulatif' : 'Aucun créneau libre pour cette visite'}
            </Button>
          </div>
        </form>
      ) : (
        <div className={s.panel}>
          <h2 id="book-title" className={s.slotsTitle}>Récapitulatif</h2>
          <dl className={s.recap}>
            <div><dt>Visite</dt><dd>{tour?.title}</dd></div>
            <div><dt>Jour et heure</dt><dd>{slot?.label}</dd></div>
            <div><dt>Personnes</dt><dd>{personnes(n)}</dd></div>
            <div><dt>Au nom de</dt><dd>{name.trim()}</dd></div>
            <div><dt>Prix</dt><dd>Gratuit, sans compte</dd></div>
          </dl>
          {err && <p className={s.error} role="alert">{err}</p>}
          <div className={s.row}>
            <Button onClick={confirm} disabled={busy || !online}>{busy ? 'Réservation…' : 'Confirmer la réservation'}</Button>
            <Button variant="ghost" onClick={() => setStep('choose')}>Modifier</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Data Detective, unchanged: each slot's displayed number, its trust badge and the «Vérifier» link. */
function SlotCheck({ slot }: { slot: Slot }) {
  const { bookings, decisions, lastMcpBookingAt } = useStore();
  const v = slotView(slot, bookings, decisions);
  const [flash, setFlash] = useState(false);
  const tour = tourById(slot.tourId)!;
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
  const needsCheck = v.status === 'anomalie' || v.status === 'a-verifier';
  return (
    <Card className={`${s.slot} ${slot.demo === 'duplicate' ? s.demo : ''} ${flash ? s.flash : ''}`} id={slot.id} role="article" aria-labelledby={`t-${slot.id}`}>
      {slot.demo === 'duplicate' && <p className={s.eyebrow}><Search size={14} aria-hidden="true" /> Créneau de démonstration Data Detective</p>}
      <h3 id={`t-${slot.id}`}>{tour.title}, {slot.label}</h3>
      <p className={s.free} aria-live="polite"><AnimatedNumber value={v.displayedFree} /> <small>places libres sur {slot.capacity}</small></p>
      <div className={s.row}>
        <TrustBadge v={v} />
        {fromAi.length > 0 && <span className={s.source}><Ticket aria-hidden="true" /> {fromAi.length} nouvelle(s) réservation(s)</span>}
      </div>
      {v.decision && <p className={s.note}>Décision {v.decision.id} : <q>{v.decision.reason}</q> ({v.decision.decidedBy})</p>}
      <Button variant={needsCheck ? 'primary' : 'ghost'} href={`/reservations/${slot.id}/verifier`}>
        <Search aria-hidden="true" /> Vérifier ce résultat
        <span className="sr-only"> : {v.displayedFree} places libres, {tour.title}, {slot.label}</span>
      </Button>
    </Card>
  );
}

export default function Reservations() {
  const { bookings, decisions, sync } = useStore();
  const [resetMsg, setResetMsg] = useState('');
  const [autoMsg, setAutoMsg] = useState('');
  const { online } = useOffline();
  useEffect(() => { startSync(); startNetworkStatus(); }, []);
  const demo = slotView(allSlots.find((x) => x.id === DEMO_SLOT_ID)!, bookings, decisions);
  // Automatic reset of the shared demo data: once the data are known (sync settled), if nothing new was
  // booked or decided for IDLE_RESET_MS, restore the original data. An active tester is never wiped mid-test.
  useEffect(() => {
    if (sync === 'connecting' || (bookings.length === 0 && decisions.length === 0)) return;
    const stamps = [...bookings.map((b) => Date.parse(b.createdAt)), ...decisions.map((d) => Date.parse(d.at))].filter(Number.isFinite);
    const latest = stamps.length ? Math.max(...stamps) : 0;
    const t = window.setTimeout(() => {
      actions.resetDemo();
      setAutoMsg('Données de démonstration remises à zéro automatiquement (15 min sans activité).');
    }, Math.max(0, latest + IDLE_RESET_MS - Date.now()));
    return () => clearTimeout(t);
  }, [sync, bookings, decisions]);
  // a link to /reservations#S-… (from the verifier) opens the jury panel
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => { if (/^#S-/.test(window.location.hash)) setOpen(true); }, 0);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <PageHeader badge="Billetterie · gratuite et sans compte" title={<>Réserver une <em>visite guidée</em></>}
        lead="Choisissez une visite, un jour et le nombre de personnes. C’est gratuit et sans compte." />
      <div className={s.wrap}>
        {!online && (
          <Notice tone="warn" title="Réservation indisponible hors ligne.">
            La réservation a besoin d’Internet : rien n’est mis en attente ni envoyé plus tard. Le <Link href="/assistant">guide du musée</Link> reste disponible sans connexion.
          </Notice>
        )}

        <Notice title="Données de démonstration partagées — les réservations de test modifient les places.">
          Elles reviennent automatiquement à leur état d’origine après 15 minutes sans nouvelle réservation.
          {autoMsg && <> {autoMsg}</>}
        </Notice>

        <Booking />

        <div className={s.row}>
          <span className={`${s.sync} ${sync === 'live' ? s.live : ''}`} title="Les places sont partagées avec le serveur MCP">
            <span className={s.pulse} aria-hidden="true" />
            {sync === 'live' ? 'Places en direct, partagées avec les IA' : sync === 'connecting' ? 'Connexion au serveur…' : 'Mode hors ligne : réservations gardées dans ce navigateur'}
          </span>
          <Link href="/mcp" className={s.source}><Bot aria-hidden="true" /> Une IA peut aussi réserver ici : voir le Concierge IA</Link>
        </div>

        <details className={s.jury} open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
          <summary>
            <Search aria-hidden="true" />
            <span><b>Démonstration jury · Vérifier un chiffre</b><small>Data Detective : d’où vient chaque nombre de places affiché ?</small></span>
          </summary>
          <div className={s.panel}>
            <p style={{ margin: 0 }}>
              Le créneau « {tourById(demo.slot.tourId)!.title}, {demo.slot.label} » affiche {demo.displayedFree} places libres. Est-ce juste ? Chaque nombre ci-dessous peut être vérifié : la source, la règle, le contrôle rejoué, la décision et son journal.
            </p>
            <div className={s.row}>
              <Button href={`/reservations/${DEMO_SLOT_ID}/verifier`}>Vérifier les {demo.displayedFree} places libres</Button>
              <Button variant="ghost" onClick={() => { actions.resetDemo(); setResetMsg('Démo réinitialisée : données d’origine restaurées, journal vidé.'); }}>
                <RotateCcw aria-hidden="true" /> Réinitialiser la démo
              </Button>
            </div>
            {resetMsg && <p role="status" className={s.status}>{resetMsg}</p>}
            <div className={s.checks}>
              {allSlots.map((x) => <SlotCheck key={x.id} slot={x} />)}
            </div>
          </div>
        </details>
      </div>
    </>
  );
}
