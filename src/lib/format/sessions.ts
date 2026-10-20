import type { Session } from "../api/types";
import {
  WEEKDAY_GENITIVE,
  WEEKDAY_NOMINATIVE,
  capitalize,
  dateOf,
  ddmm,
  hm,
  wdIndex,
} from "./polish";

export interface SessionRow {
  id: string;
  icon: "event" | "event_busy";
  /** 'Czwartek 16.10, 17:00' */
  title: string;
  /** 'Widok sesji otworzy się tego dnia' (first row) / 'Przeniesiona z czwartku 30.10' (moved) / null */
  caption: string | null;
}

/** Rows for the T04 "Kalendarz sesji" card. */
export function toSessionRows(sessions: Session[]): SessionRow[] {
  return sessions.map((s, i) => {
    const date = dateOf(s.startsAt);
    const title = `${capitalize(WEEKDAY_NOMINATIVE[wdIndex(date)])} ${ddmm(date)}, ${hm(s.startsAt)}`;
    if (s.movedFrom) {
      const orig = dateOf(s.movedFrom);
      return {
        id: s.id,
        icon: "event_busy",
        title,
        caption: `Przeniesiona z ${WEEKDAY_GENITIVE[wdIndex(orig)]} ${ddmm(orig)}`,
      };
    }
    return { id: s.id, icon: "event", title, caption: i === 0 ? "Widok sesji otworzy się tego dnia" : null };
  });
}
