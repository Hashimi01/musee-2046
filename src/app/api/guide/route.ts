import { NextResponse } from "next/server";
import { findFacts } from "@/lib/guide/exhibit-source";
import { fallbackAnswer } from "@/lib/guide/fallback";
import { GUIDE_MODEL, askModel, type LlmResult } from "@/lib/guide/llm";
import { allow } from "@/lib/guide/rate-limit";
import { MAX_QUESTION_LENGTH, type GuideAnswer } from "@/lib/guide/types";


// The API key lives only here, in process.env on the server.
// The browser sends { exhibitId, question } and gets back a GuideAnswer: never the key.

// Same question about the same work = same answer (proposal by GreenSkill, measured 50 → 4 model calls):
// an AI answer is kept 24 h, so the next identical question costs 0 model call (aiCalls: 0).
// Only AI answers are kept, never fallbacks (they are free, and a failure must not stick).
// Key = model + work + normalised question. Identical questions arriving together share one call.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 500;
const answers = new Map<string, { at: number; value: GuideAnswer }>();
const inFlight = new Map<string, Promise<LlmResult>>();
const cacheKey = (exhibitId: string | undefined, q: string) =>
  `${GUIDE_MODEL}|${exhibitId ?? ""}|${q.normalize("NFKC").toLowerCase().replace(/[\s?!.,;:«»"'’]+/g, " ").trim()}`;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON attendu." }, { status: 400 });
  }

  const { exhibitId, question } = (body ?? {}) as Record<string, unknown>;
  if (typeof question !== "string" || !question.trim()) {
    return NextResponse.json({ error: "Posez une question." }, { status: 400 });
  }
  if (exhibitId !== undefined && typeof exhibitId !== "string") {
    return NextResponse.json({ error: "Œuvre inconnue." }, { status: 400 });
  }

  const q = question.trim().slice(0, MAX_QUESTION_LENGTH);
  const facts = findFacts(exhibitId);

  const key = cacheKey(exhibitId, q);
  const hit = answers.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return reply({ ...hit.value, aiCalls: 0 });

  // A pending identical question: wait for its answer instead of a second model call.
  const pending = inFlight.get(key);
  if (pending) {
    const shared = await pending;
    if (shared.ok) return reply({ answer: shared.answer, confidence: shared.confidence, mode: "ai", aiCalls: 0 });
    return reply(fallbackAnswer(facts, q, shared.reason));
  }

  const clientId = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allow(clientId)) {
    return reply(fallbackAnswer(facts, q, "rate_limited"));
  }

  const call = askModel(facts, q);
  inFlight.set(key, call);
  let result: LlmResult;
  try {
    result = await call;
  } finally {
    inFlight.delete(key);
  }
  if (!result.ok) return reply(fallbackAnswer(facts, q, result.reason));

  const value: GuideAnswer = { answer: result.answer, confidence: result.confidence, mode: "ai", aiCalls: 1 };
  if (answers.size >= CACHE_MAX) answers.delete(answers.keys().next().value as string);
  answers.set(key, { at: Date.now(), value });
  return reply(value);
}

function reply(answer: GuideAnswer) {
  return NextResponse.json(answer, { headers: { "Cache-Control": "no-store" } });
}
