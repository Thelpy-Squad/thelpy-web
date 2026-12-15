import type { WidgetId } from "../api/types";

export const UNIVERSAL_APPROACH = "Uniwersalne" as const;

export type TherapeuticApproach =
  | typeof UNIVERSAL_APPROACH
  | "CBT"
  | "TSR"
  | "REBT"
  | "ACT"
  | "Psychodynamiczny"
  | "Psychoanalityczny";

export const THERAPEUTIC_APPROACHES: readonly TherapeuticApproach[] = [
  "CBT",
  "TSR",
  "REBT",
  "ACT",
  "Psychodynamiczny",
  "Psychoanalityczny",
  UNIVERSAL_APPROACH,
];

export interface WidgetCatalogEntry {
  id: WidgetId;
  icon: string;
  title: string;
  description: string;
  state: "normal" | "soon" | "locked";
  approaches: readonly TherapeuticApproach[];
}

export function matchesApproaches(
  entryApproaches: readonly TherapeuticApproach[],
  selected: readonly TherapeuticApproach[],
): boolean {
  if (selected.length === 0) return true;
  if (entryApproaches.includes(UNIVERSAL_APPROACH)) return true;
  return selected.some((tag) => entryApproaches.includes(tag));
}

/** Modules of T04, in order. Only `state: 'normal'` entries are toggleable. */
export const WIDGET_CATALOG: WidgetCatalogEntry[] = [
  {
    id: "stress",
    icon: "bolt",
    title: "Momenty stresu",
    description:
      "Zegarek wychwytuje napięcie, pacjent może też oznaczyć moment ręcznie. Ty zobaczysz tylko liczbę i porę dnia.",
    state: "normal",
    approaches: [UNIVERSAL_APPROACH],
  },
  {
    id: "mood",
    icon: "sentiment_satisfied",
    title: "Ocena samopoczucia",
    description: "Wieczorne pytanie „Jak minął dzień?” – buźka i emocje, zajmuje kilka sekund.",
    state: "normal",
    approaches: [UNIVERSAL_APPROACH],
  },
  {
    id: "homework",
    icon: "task_alt",
    title: "Zadania domowe",
    description: "Zadania, które ustalacie na sesji, z przypomnieniami w telefonie.",
    state: "normal",
    approaches: ["CBT", "TSR"],
  },
  {
    id: "notes",
    icon: "edit_note",
    title: "Notes",
    description: "Prywatne notatki pacjenta. Na sesji pacjent sam decyduje, co pokazać.",
    state: "normal",
    approaches: [UNIVERSAL_APPROACH],
  },
  {
    id: "thought-table",
    icon: "table_chart",
    title: "Tabela myśli",
    description: "Zapis sytuacji, myśli automatycznych, emocji i bardziej wspierających interpretacji między sesjami.",
    state: "soon",
    approaches: ["CBT", "REBT"],
  },
  {
    id: "anxiety-situations",
    icon: "psychology",
    title: "Sytuacje lękowe",
    description: "Rejestrowanie sytuacji wywołujących lęk, poziomu napięcia i sposobów radzenia sobie.",
    state: "soon",
    approaches: ["CBT", "ACT"],
  },
  {
    id: "dream-journal",
    icon: "bedtime",
    title: "Dziennik snów",
    description: "Notowanie snów i skojarzeń pacjenta tuż po przebudzeniu do omówienia na sesji.",
    state: "soon",
    approaches: ["Psychodynamiczny", "Psychoanalityczny"],
  },
  {
    id: "crisis",
    icon: "support",
    title: "Pomoc w kryzysie",
    description: "Numery 112 i telefony zaufania, zawsze jednym dotknięciem.",
    state: "locked",
    approaches: [UNIVERSAL_APPROACH],
  },
  {
    id: "privacy",
    icon: "shield_person",
    title: "Prywatność",
    description: "Pacjent zawsze widzi, co i kiedy trafia do panelu, i może usunąć swoje dane.",
    state: "locked",
    approaches: [UNIVERSAL_APPROACH],
  },
];
