import { TZDate } from "@date-fns/tz";
import { format, formatISO } from "date-fns";
import type { ISODate, ISODateTime, Weekday } from "./api/types";

/** Every date in the panel is shown and computed in Warsaw time. */
export const TZ = "Europe/Warsaw";

function inWarsaw(d: Date | string): TZDate {
  return new TZDate(typeof d === "string" ? new Date(d).getTime() : d.getTime(), TZ);
}

/** Warsaw local calendar date of an instant: 'YYYY-MM-DD'. */
export function localDate(d: Date | string): ISODate {
  return format(inWarsaw(d), "yyyy-MM-dd");
}

/** Warsaw local time 'H:mm' (no leading zero). */
export function localTime(d: Date | string): string {
  return format(inWarsaw(d), "H:mm");
}

/** Warsaw local hour 0..23. */
export function localHour(d: Date | string): number {
  return inWarsaw(d).getHours();
}

/** ISO 8601 string with the Warsaw offset, e.g. '2025-10-16T16:31:00+02:00'. */
export function toISO(d: Date): ISODateTime {
  return formatISO(inWarsaw(d));
}

function parseISODate(d: ISODate): [number, number, number] {
  const [y, m, day] = d.split("-").map(Number);
  return [y, m, day];
}

/** Calendar arithmetic on a local date. */
export function addDays(d: ISODate, n: number): ISODate {
  const [y, m, day] = parseISODate(d);
  const u = new Date(Date.UTC(y, m - 1, day + n));
  return u.toISOString().slice(0, 10);
}

/** ISO weekday of a local date (1 = Monday ... 7 = Sunday). */
export function weekdayOf(d: ISODate): Weekday {
  const [y, m, day] = parseISODate(d);
  const js = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  return (js === 0 ? 7 : js) as Weekday;
}

/** The instant at a Warsaw local date and 'HH:mm' time. */
export function zoned(date: ISODate, time: string): Date {
  const [y, m, day] = parseISODate(date);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, day, hh, mm, 0, TZ).getTime());
}

/** Same Warsaw calendar day. */
export function sameLocalDay(a: Date | string, b: Date | string): boolean {
  return localDate(a) === localDate(b);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: ISODate, b: ISODate): number {
  const [ay, am, ad] = parseISODate(a);
  const [by, bm, bd] = parseISODate(b);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** Parses 'YYYY-MM-DDTHH:mm[:ss]' without an offset as Warsaw local time; otherwise as ISO. Null if invalid. */
export function parseInstant(text: string): Date | null {
  const naive = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::\d{2})?)?$/.exec(text.trim());
  if (naive) return zoned(naive[1], naive[2] ?? "00:00");
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? null : d;
}
