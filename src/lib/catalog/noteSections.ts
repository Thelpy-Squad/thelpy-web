import type { NoteSectionConfig } from "../api/types";

export const MAX_NOTE_SECTIONS = 6;
export const CUSTOM_SECTION_ICON = "edit_note";

export const DEFAULT_NOTE_SECTIONS: NoteSectionConfig[] = [
  { id: "default-week", title: "Co się wydarzyło w tym tygodniu", kind: "default", icon: CUSTOM_SECTION_ICON },
  { id: "default-feel", title: "Jak się z tym czuję", kind: "default", icon: CUSTOM_SECTION_ICON },
  { id: "default-talk", title: "O czym chcę porozmawiać na sesji", kind: "default", icon: CUSTOM_SECTION_ICON },
];
