import type { GuideFacts } from "./exhibit-source";
import type { FallbackReason, GuideAnswer } from "./types";

// Answers written in advance from the exhibit card: no AI involved.
// Used whenever the AI is missing, slow, failing or refuses.

const WHY = /pourquoi|important|sert|change|utile|why|matter|لماذا|أهمية/i;
const WHEN = /quand|année|date|when|year|متى|سنة/i;

export function fallbackAnswer(
  facts: GuideFacts | null,
  question: string,
  reason: FallbackReason,
): GuideAnswer {
  const base = { mode: "fallback" as const, reason, aiCalls: 0 as const };

  if (!facts) {
    return {
      ...base,
      confidence: "out_of_scope",
      answer:
        "Choisissez une œuvre dans une salle, puis appuyez sur «Demander au guide» : je vous lirai sa fiche.",
    };
  }

  const imagined = facts.imagined ? " Cette œuvre est imaginée : elle décrit un futur possible." : "";

  // A year the card does not mention (e.g. the trap «Internet en 2040»): admit it, invent nothing.
  const otherYear = question.match(/\b(19|20)\d{2}\b/g)?.find((y) => Number(y) !== facts.year);
  if (otherYear) {
    return {
      ...base,
      confidence: "out_of_scope",
      answer: `La fiche de «${facts.title}» ne dit rien sur ${otherYear} : je préfère ne pas inventer. Elle parle de ${facts.year}.`,
    };
  }

  if (WHEN.test(question)) {
    return { ...base, confidence: "sure", answer: `«${facts.title}» date de ${facts.year}.${imagined}` };
  }
  if (WHY.test(question) && facts.meaning) {
    return { ...base, confidence: "sure", answer: `${facts.meaning}${imagined}` };
  }
  return {
    ...base,
    confidence: "unsure",
    answer: `Voici la fiche de «${facts.title}» (${facts.year}) : ${facts.summary}${facts.meaning ? ` ${facts.meaning}` : ""}${imagined}`,
  };
}
