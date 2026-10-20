// Polish words and low-level date pieces shared by the formatters. All Warsaw time.
import { localDate, localTime, weekdayOf } from "../time";
import type { ISODate, Weekday } from "../api/types";

export const MONTHS_GENITIVE = [
  "stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca",
  "lipca", "sierpnia", "września", "października", "listopada", "grudnia",
];

/** Index 0 = Monday. */
export const WEEKDAY_NOMINATIVE = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];
export const WEEKDAY_ACCUSATIVE = ["poniedziałek", "wtorek", "środę", "czwartek", "piątek", "sobotę", "niedzielę"];
export const WEEKDAY_GENITIVE = ["poniedziałku", "wtorku", "środy", "czwartku", "piątku", "soboty", "niedzieli"];
export const WEEKDAY_PLURAL = ["poniedziałki", "wtorki", "środy", "czwartki", "piątki", "soboty", "niedziele"];
export const WEEKDAY_SHORT = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Polish plural: 1 -> one, 2–4 (not 12–14) -> few, else many. */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const d = n % 10;
  const dd = n % 100;
  if (d >= 2 && d <= 4 && !(dd >= 12 && dd <= 14)) return few;
  return many;
}

export function wdIndex(date: ISODate): number {
  return weekdayOf(date) - 1;
}

export function wdIndexOfRule(weekday: Weekday): number {
  return weekday - 1;
}

/** "w" or "we" before a weekday in the accusative ("we wtorek", "w środę"). */
export function prepositionW(index: number): string {
  return index === 1 ? "we" : "w";
}

function parts(date: ISODate): { d: number; m: number } {
  const [, m, d] = date.split("-").map(Number);
  return { d, m };
}

/** '16.10' */
export function ddmm(date: ISODate): string {
  const [, m, d] = date.split("-");
  return `${d}.${m}`;
}

/** '16 października' */
export function dayMonth(date: ISODate): string {
  const { d, m } = parts(date);
  return `${d} ${MONTHS_GENITIVE[m - 1]}`;
}

/** '9–15 października' or '28 września – 4 października' */
export function dayRange(from: ISODate, to: ISODate): string {
  const a = parts(from);
  const b = parts(to);
  if (a.m === b.m) return `${a.d}–${b.d} ${MONTHS_GENITIVE[b.m - 1]}`;
  return `${dayMonth(from)} – ${dayMonth(to)}`;
}

/** 'H:mm' of an instant (Warsaw). */
export function hm(at: string | Date): string {
  return localTime(at);
}

/** Strips a leading zero from 'HH:mm'. */
export function hmFromString(time: string): string {
  const [h, m] = time.split(":");
  return `${Number(h)}:${m}`;
}

export function dateOf(at: string | Date): ISODate {
  return localDate(at);
}
