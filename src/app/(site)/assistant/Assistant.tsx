"use client";
// Porté de vallomar/src/pages/Assistant.tsx : même logique (base locale, moteur, dictée, lecture, mesures).
// Changements du port : Next (Link, "use client"), kit UI du musée (src/components/ui) au lieu des classes
// de vallomar, interface en français seulement (le site n'a pas d'i18n ; le guide répond toujours en FR/EN/AR),
// et, sous chaque réponse, la sobriété rendue visible : « 0 octet réseau · X ms · source ».
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, CloudOff, Gauge, Mic, MicOff, Send, ShieldCheck, Trash2, Volume2, VolumeX, Wifi, WifiOff } from "lucide-react";
import { createEngine, answerToText, type Answer, type Engine } from "@/assistant/engine";
import type { GuideLang, KbIndex } from "@/assistant/types";
import { UI } from "@/assistant/ui-strings";
import { Badge, Button, Card, Chip, Notice, PageHeader, Section } from "@/components/ui";
import { refreshOfflineStatus, startOffline, useOffline } from "@/lib/offline";
import { pauseSync } from "@/lib/store";
import s from "./assistant.module.css";

/* ───────── chargement unique de la base locale (mise en cache par le service worker) ───────── */
let kbPromise: Promise<{ engine: Engine; bytes: number; docs: number; loadMs: number; indexMs: number }> | null = null;
function loadKb() {
  kbPromise ??= (async () => {
    const t0 = performance.now();
    const res = await fetch("/kb/index.json");
    if (!res.ok) throw new Error(String(res.status));
    const text = await res.text();
    const t1 = performance.now();
    const kb = JSON.parse(text) as KbIndex;
    const engine = createEngine(kb);
    const t2 = performance.now();
    return { engine, bytes: text.length, docs: kb.docs.length, loadMs: t2 - t0, indexMs: t2 - t1 };
  })();
  kbPromise.catch(() => (kbPromise = null));
  return kbPromise;
}

interface Turn {
  id: number;
  q: string;
  a: Answer;
  /** octets réseau mesurés pendant la réponse (null = mesure en cours) */
  net: number | null;
}

type SR = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void };
const speechLang: Record<GuideLang, string> = { fr: "fr-FR", en: "en-US", ar: "ar-SA" };

function networkBytes(): number {
  try {
    const nav = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    return [...nav, ...res].reduce((sum, e) => sum + (e.transferSize || 0), 0);
  } catch {
    return 0;
  }
}
/** Octets (et requêtes) partis sur le réseau depuis l'instant t0 : ce que la réponse a coûté. */
function bytesSince(t0: number): number {
  try {
    return (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
      .filter((e) => e.startTime >= t0)
      .reduce((sum, e) => sum + Math.max(e.transferSize || 0, 1), 0);
  } catch {
    return 0;
  }
}

const fmtKb = (b: number) => `${(b / 1024).toFixed(1)} Ko`;
const fmtNet = (b: number) => (b === 0 ? "0 octet réseau" : b < 1024 ? `${b} octets réseau` : `${fmtKb(b)} réseau`);

export default function Assistant() {
  const siteLang: GuideLang = "fr";
  const ui = UI[siteLang];
  const { online, offlineReady, precacheBytes } = useOffline();
  const [engine, setEngine] = useState<Engine | null>(null);
  const [kbInfo, setKbInfo] = useState<{ bytes: number; docs: number } | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [answerLang, setAnswerLang] = useState<GuideLang | "auto">("auto");
  const [simple, setSimple] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [live, setLive] = useState("");
  const [times, setTimes] = useState<number[]>([]);
  const [testOpen, setTestOpen] = useState(false);
  // Après « Recharger après coupure », la page revient hors ligne : le test s'ouvre de lui-même.
  useEffect(() => { if (!navigator.onLine) setTestOpen(true); }, []);
  const [env, setEnv] = useState<{ sr: (new () => SR) | null; speak: boolean; sw: boolean; mem?: number }>({ sr: null, speak: false, sw: false });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recRef = useRef<SR | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);

  // Capacités du navigateur lues après le montage (rien de tout ça n'existe au rendu serveur).
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    setEnv({ sr: w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null, speak: "speechSynthesis" in window, sw: "serviceWorker" in navigator && process.env.NODE_ENV === "production", mem });
  }, []);

  useEffect(() => {
    startOffline();
    refreshOfflineStatus();
    pauseSync(true);
    let alive = true;
    loadKb()
      .then((r) => {
        if (!alive) return;
        setEngine(r.engine);
        setKbInfo({ bytes: r.bytes, docs: r.docs });
        // point d'accès pour les mesures automatisées (scripts/assistant-measure.mjs) : calcul local uniquement
        (window as unknown as { __guide?: unknown }).__guide = {
          version: r.engine.version,
          loadMs: r.loadMs,
          indexMs: r.indexMs,
          ask: (question: string, o?: Parameters<Engine["ask"]>[1]) => r.engine.ask(question, { online: navigator.onLine, uiLang: siteLang, ...o }),
        };
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
      pauseSync(false);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      recRef.current?.stop();
    };
  }, [siteLang]);

  useEffect(() => {
    if (turns.length) endRef.current?.scrollIntoView({ block: "nearest", behavior: document.documentElement.dataset.motion === "off" ? "auto" : "smooth" });
  }, [turns.length]);

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || !engine) return;
    const t0 = performance.now();
    const a = engine.ask(text, { lang: answerLang, simple, online, uiLang: siteLang });
    const id = ++idRef.current;
    setTurns((t) => [...t.slice(-19), { id, q: text, a, net: null }]);
    setTimes((t) => [...t.slice(-49), a.ms]);
    setLive(`${ui.guide} (${ui.confidence[a.confidence]}) : ${answerToText(a)}`);
    setQ("");
    inputRef.current?.focus();
    // La sobriété mesurée, pas affirmée : on compte ce qui part sur le réseau pendant une seconde.
    window.setTimeout(() => setTurns((ts) => ts.map((x) => (x.id === id ? { ...x, net: bytesSince(t0) } : x))), 1000);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(q);
  };

  const toggleMic = () => {
    if (!env.sr) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    try {
      const rec = new env.sr();
      rec.lang = speechLang[answerLang === "auto" ? siteLang : answerLang];
      rec.interimResults = false;
      rec.onresult = (e) => {
        const said = e.results[0]?.[0]?.transcript ?? "";
        setQ(said);
        if (said) ask(said);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const speak = (t: Turn) => {
    if (!env.speak) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking === t.id) {
      setSpeaking(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(answerToText(t.a));
    u.lang = speechLang[t.a.lang];
    u.onend = () => setSpeaking(null);
    u.onerror = () => setSpeaking(null);
    setSpeaking(t.id);
    synth.speak(u);
  };

  const lastTurn = turns.length ? turns[turns.length - 1] : null;

  const median = useMemo(() => {
    if (!times.length) return 0;
    const sorted = [...times].sort((x, y) => x - y);
    return sorted[Math.floor(sorted.length / 2)];
  }, [times]);

  return (
    <div className={s.page} lang={siteLang}>
      <PageHeader badge={ui.kicker} title={<>Questions sur le musée, <em>hors ligne</em></>} lead={ui.lead}>
        {/* Un seul statut (demande des testeurs) ; l'état de la connexion n'apparaît que dans le test. */}
        <div className={s.status}>
          <Badge tone={offlineReady ? "ok" : "warn"} data-testid="offline-badge" role="status" className={s.statusBadge}>
            {offlineReady ? <CheckCircle2 size={14} aria-hidden="true" /> : <CloudOff size={14} aria-hidden="true" />} {offlineReady ? ui.ready : env.sw ? ui.notReady : ui.devNoSw}
          </Badge>
          <Button variant="secondary" aria-expanded={testOpen} aria-controls="test-hors-connexion" onClick={() => setTestOpen((v) => !v)}>
            <WifiOff aria-hidden="true" /> Tester hors connexion
          </Button>
        </div>
        {testOpen && (
          <div id="test-hors-connexion" className={s.test}>
            <Notice title="Tester hors connexion" icon={online ? <Wifi size={18} /> : <WifiOff size={18} />}>
              {/* Trois états explicites, lus en direct (rien n'est supposé). */}
              <dl className={s.checks} data-testid="offline-test">
                <div>
                  <dt>Index local prêt</dt>
                  <dd data-testid="check-index">{engine && offlineReady ? "oui" : engine ? "oui en mémoire, pas encore gardé hors ligne" : "non"}</dd>
                </div>
                <div>
                  <dt>Connexion coupée</dt>
                  <dd data-testid="net-badge">{online ? "non" : "oui"}</dd>
                </div>
                <div>
                  <dt>Réponse calculée localement</dt>
                  <dd data-testid="check-local">
                    {lastTurn ? (lastTurn.net === null ? "mesure en cours…" : lastTurn.net === 0 ? `oui : 0 octet réseau, ${lastTurn.a.ms.toFixed(1)} ms` : `non : ${fmtNet(lastTurn.net)}`) : "posez une question"}
                  </dd>
                </div>
              </dl>
              {online ? (
                <div className={s.pending} data-testid="test-pending">
                  <p>
                    <b>Test non effectué : connexion active</b> — coupez le réseau (mode avion, ou Wi-Fi et données) puis « Recharger après coupure ».
                  </p>
                  <Button variant="secondary" onClick={() => window.location.reload()}>
                    Recharger après coupure
                  </Button>
                </div>
              ) : (
                <p className={s.now} data-testid="test-running">
                  <b>Test en cours : connexion coupée.</b> Posez une question ci-dessous : la réponse vient de l&apos;index local.
                </p>
              )}
            </Notice>
          </div>
        )}
        <p className={s.privacy}>
          <ShieldCheck size={16} aria-hidden="true" /> {ui.privacy}
        </p>
      </PageHeader>

      <Section aria-labelledby="guide-q-label">
        <Card tone="accent" className={s.box}>
          <form onSubmit={submit} className={s.form}>
            <label id="guide-q-label" htmlFor="guide-q" className={s.label}>{ui.label}</label>
            <div className={s.row}>
              <textarea
                id="guide-q"
                ref={inputRef}
                className={s.input}
                rows={2}
                value={q}
                dir="auto"
                placeholder={ui.placeholder}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    ask(q);
                  }
                }}
                disabled={!engine}
                maxLength={300}
              />
              <div className={s.actions}>
                {env.sr && <span className={s.micNote} id="mic-note">{ui.voiceNote}</span>}
                {env.sr && (
                  <Button variant="secondary" className={s.icon} aria-describedby="mic-note" onClick={toggleMic} aria-pressed={listening} title={listening ? ui.micStop : ui.mic} disabled={!engine}>
                    {listening ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
                    <span className="sr-only">{listening ? ui.micStop : ui.mic}</span>
                  </Button>
                )}
                <Button type="submit" disabled={!engine || !q.trim()}>
                  <Send aria-hidden="true" /> {ui.ask}
                </Button>
              </div>
            </div>
            {listening && <p className={s.muted} role="status">{ui.listening}</p>}
          </form>

          <div className={s.options}>
            <fieldset className={s.fieldset}>
              <legend className={s.legend}>{ui.answerLang}</legend>
              {(["auto", "fr", "en", "ar"] as const).map((l) => (
                <Chip key={l} aria-pressed={answerLang === l} onClick={() => setAnswerLang(l)} lang={l === "auto" ? undefined : l}>
                  {l === "auto" ? ui.auto : l === "fr" ? "FR" : l === "en" ? "EN" : "عربي"}
                </Chip>
              ))}
            </fieldset>
            <Chip aria-pressed={simple} onClick={() => setSimple((v) => !v)}>{ui.simple}</Chip>
            {turns.length > 0 && (
              <Chip onClick={() => { setTurns([]); setLive(""); if (env.speak) window.speechSynthesis.cancel(); }}>
                <Trash2 size={14} aria-hidden="true" /> {ui.clear}
              </Chip>
            )}
          </div>

          {!engine && !error && <p className={s.muted} aria-busy="true">{ui.loading}</p>}
          {error && <Notice tone="danger">{ui.loadError}</Notice>}

          {engine && turns.length === 0 && (
            <div className={s.examples}>
              <p className={s.muted}>{ui.examples}</p>
              <ul>
                {ui.ex.map((x) => (
                  <li key={x}>
                    <Chip dir="auto" onClick={() => ask(x)}>{x}</Chip>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ol className={s.chat} aria-label={ui.title}>
            {turns.map((t) => (
              <li key={t.id}>
                <p className={s.q} dir="auto"><span className="sr-only">{ui.you} : </span>{t.q}</p>
                <article className={s.a} lang={t.a.lang} dir={t.a.lang === "ar" ? "rtl" : "ltr"} data-testid="answer" data-lang={t.a.lang} data-confidence={t.a.confidence}>
                  <header className={s.aHead}>
                    <Badge tone={t.a.confidence === "high" ? "ok" : t.a.confidence === "medium" ? "warn" : "danger"}>
                      <span className={s.dots} data-c={t.a.confidence} aria-hidden="true"><i /><i /><i /></span>
                      {UI[t.a.lang].confidence[t.a.confidence]}
                    </Badge>
                    {env.speak && (
                      <Button variant="ghost" className={s.icon} onClick={() => speak(t)} aria-pressed={speaking === t.id} title={speaking === t.id ? UI[t.a.lang].stop : UI[t.a.lang].speak}>
                        {speaking === t.id ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                        <span className="sr-only">{speaking === t.id ? UI[t.a.lang].stop : UI[t.a.lang].speak}</span>
                      </Button>
                    )}
                  </header>
                  <p className={s.intro}>{t.a.intro}</p>
                  {t.a.items.length > 0 && (
                    <ul className={s.items}>
                      {t.a.items.map((it) => (
                        <li key={it.url + it.title}>
                          <Link href={it.url} prefetch={false}>{it.title}</Link>
                          {it.detail && <span className={s.detail}>{it.detail}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {t.a.notes.map((n) => (
                    <p key={n} className={t.a.intent === "booking" ? `${s.note} ${s.warn}` : s.note} dir="auto">{n}</p>
                  ))}
                  {t.a.hassaniya && <p className={s.note}>{UI[t.a.lang].hassaniya}</p>}
                  {t.a.sources.length > 0 && (
                    <footer className={s.sources}>
                      <span>{UI[t.a.lang].sources} :</span>
                      <ul>
                        {t.a.sources.map((src) => (
                          <li key={src.id}>
                            <Link href={src.url} prefetch={false} data-source={src.id}>{src.title}</Link>
                          </li>
                        ))}
                      </ul>
                    </footer>
                  )}
                  {/* La sobriété rendue visible, mesurée pour CETTE réponse. */}
                  <p className={s.frugal} dir="ltr" lang="fr" data-testid="frugal">
                    {t.net === null ? "mesure du réseau…" : fmtNet(t.net)} · {t.a.ms.toFixed(1)} ms · {t.a.sources[0] ? `source : ${t.a.sources[0].title}` : "aucune source sûre"}
                  </p>
                </article>
              </li>
            ))}
          </ol>
          <div ref={endRef} />
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{live}</div>
        </Card>

        <details className={s.metrics} id="mesures">
          <summary><Gauge size={16} aria-hidden="true" /> {ui.metrics}</summary>
          <dl>
            <div><dt>{ui.mKb}</dt><dd>{kbInfo ? `${fmtKb(kbInfo.bytes)} · ${kbInfo.docs} ${ui.mDocs}` : "…"}</dd></div>
            <div><dt>{ui.mLast}</dt><dd>{times.length ? `${times[times.length - 1].toFixed(1)} ms` : "…"}</dd></div>
            <div><dt>{ui.mMedian}</dt><dd>{times.length ? `${median.toFixed(1)} ms (${times.length})` : "…"}</dd></div>
            <div><dt>{ui.mMem}</dt><dd>{env.mem ? `${(env.mem / 1048576).toFixed(1)} Mo` : ui.mNa}</dd></div>
            <div><dt>{ui.mNet}</dt><dd>{turns.length || kbInfo ? fmtKb(networkBytes()) : "…"}</dd></div>
            <div><dt>{ui.mPre}</dt><dd>{precacheBytes ? fmtKb(precacheBytes) : "…"}</dd></div>
          </dl>
          <p className={s.small}>{ui.mNote}</p>
        </details>

        <p className={s.small}>
          Pour comprendre une œuvre précise, ouvrez-la : son <Link href="/copilote" prefetch={false}>guide de l&apos;œuvre</Link> l&apos;explique à partir de son cartel.
        </p>
      </Section>
    </div>
  );
}
