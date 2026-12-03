export const MAX_QUESTION_LENGTH = 300;

export type Confidence = "sure" | "unsure" | "out_of_scope";

/** Why the guide answered without AI. */
export type FallbackReason =
  | "no_key"
  | "timeout"
  | "error"
  | "refusal"
  | "rate_limited"
  | "invalid_output";

export type GuideRequest = {
  exhibitId?: string;
  question: string;
};

export type GuideAnswer = {
  answer: string;
  confidence: Confidence;
  mode: "ai" | "fallback";
  reason?: FallbackReason;
  /** Model calls spent on this answer: 1 for a fresh AI answer; 0 for a cached AI answer or a fallback. */
  aiCalls: 0 | 1;
};
