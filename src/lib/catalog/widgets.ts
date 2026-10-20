import type { WidgetId } from "../api/types";

export interface WidgetCatalogEntry {
  id: WidgetId;
  icon: string;
  title: string;
  description: string;
  state: "normal" | "soon" | "locked";
}

/** The eight modules of T04, in order. Only `state: 'normal'` entries are toggleable. */
export const WIDGET_CATALOG: WidgetCatalogEntry[] = [
  {
    id: "stress",
    icon: "bolt",
    title: "Momenty stresu",
    description:
      "Zegarek wychwytuje napięcie, pacjent może też oznaczyć moment ręcznie. Ty zobaczysz tylko liczbę i porę dnia.",
    state: "normal",
  },
  {
    id: "mood",
    icon: "sentiment_satisfied",
    title: "Ocena samopoczucia",
    description: "Wieczorne pytanie „Jak minął dzień?” – buźka i emocje, zajmuje kilka sekund.",
    state: "normal",
  },
  {
    id: "homework",
    icon: "task_alt",
    title: "Zadania domowe",
    description: "Zadania, które ustalacie na sesji, z przypomnieniami w telefonie.",
    state: "normal",
  },
  {
    id: "notes",
    icon: "edit_note",
    title: "Notes",
    description: "Prywatne notatki pacjenta. Na sesji pacjent sam decyduje, co pokazać.",
    state: "normal",
  },
  {
    id: "insight",
    icon: "lightbulb",
    title: "Wgląd",
    description: "Krótkie podsumowania tygodnia dla pacjenta.",
    state: "soon",
  },
  {
    id: "exercises",
    icon: "self_improvement",
    title: "Ćwiczenia",
    description: "Prowadzone ćwiczenia oddechowe i uważności.",
    state: "soon",
  },
  {
    id: "crisis",
    icon: "support",
    title: "Pomoc w kryzysie",
    description: "Numery 112 i telefony zaufania, zawsze jednym dotknięciem.",
    state: "locked",
  },
  {
    id: "privacy",
    icon: "shield_person",
    title: "Prywatność",
    description: "Pacjent zawsze widzi, co i kiedy trafia do panelu, i może usunąć swoje dane.",
    state: "locked",
  },
];
