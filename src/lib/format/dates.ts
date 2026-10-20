import { addDays, localDate } from "../time";
import { WEEKDAY_NOMINATIVE, capitalize, dayMonth, wdIndex } from "./polish";

/** 'Czwartek, 16 października' */
export function formatHeaderDate(now: Date): string {
  const today = localDate(now);
  return `${capitalize(WEEKDAY_NOMINATIVE[wdIndex(today)])}, ${dayMonth(today)}`;
}

/** 'today' | 'tomorrow' | 'yesterday' | null relative to now (Warsaw days). */
export function relativeDay(date: string, now: Date): "today" | "tomorrow" | "yesterday" | null {
  const today = localDate(now);
  if (date === today) return "today";
  if (date === addDays(today, 1)) return "tomorrow";
  if (date === addDays(today, -1)) return "yesterday";
  return null;
}
