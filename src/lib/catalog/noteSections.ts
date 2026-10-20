import type { NoteSectionConfig } from "../api/types";

export const DEFAULT_NOTE_SECTIONS: NoteSectionConfig[] = [
  { id: "default-week", title: "Co się wydarzyło w tym tygodniu", kind: "default", icon: "event_note" },
  { id: "default-feel", title: "Jak się z tym czuję", kind: "default", icon: "favorite" },
  { id: "default-talk", title: "O czym chcę porozmawiać na sesji", kind: "default", icon: "forum" },
];

export const MAX_NOTE_SECTIONS = 6;
export const CUSTOM_SECTION_ICON = "edit_note";
