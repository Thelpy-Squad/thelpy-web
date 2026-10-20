import type { ScheduleRule, Weekday } from "../api/types";

export const WEEKDAY_OPTIONS: { value: Weekday; label: string }[] = [
  { value: 1, label: "Poniedziałek" },
  { value: 2, label: "Wtorek" },
  { value: 3, label: "Środa" },
  { value: 4, label: "Czwartek" },
  { value: 5, label: "Piątek" },
];

export const FREQUENCY_OPTIONS: { value: ScheduleRule["frequency"]; label: string }[] = [
  { value: "weekly", label: "Co tydzień" },
  { value: "biweekly", label: "Co 2 tygodnie" },
];

export const DEFAULT_SESSION_MINUTES = 50;
