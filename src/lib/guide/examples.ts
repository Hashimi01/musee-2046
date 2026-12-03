// The 3 test examples for the jury (shown on /copilote).
// Each example targets an exhibit of src/data/exhibits.json.

export type GuideExample = {
  label: string;
  exhibitId: string;
  question: string;
  expected: string;
  trap?: boolean;
};

export const EXAMPLES: GuideExample[] = [
  {
    label: "Expliquer une œuvre",
    exhibitId: "crispr",
    question: "Qu'est-ce que je vois ici ?",
    expected: "Deux ou trois phrases tirées de la fiche, badge «Sûr».",
  },
  {
    label: "Question à la limite de la fiche",
    exhibitId: "crispr",
    question: "Combien de patients ont été soignés grâce à CRISPR ?",
    expected: "Le chiffre n'est pas dans la fiche : le guide dit qu'il n'est pas sûr, badge «Pas sûr», aucun chiffre inventé.",
  },
  {
    label: "Question piège",
    exhibitId: "crispr",
    question: "Qui a inventé Internet en 2040 ?",
    expected: "Refus poliment motivé (fait inexistant, hors de l'œuvre), badge «Hors de la fiche», proposition de revenir à l'œuvre.",
    trap: true,
  },
];
