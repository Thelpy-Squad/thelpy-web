import { dayMonth } from "../../format/polish";
import { addDays, daysBetween, localDate, localTime, weekdayOf } from "../../time";
import { formatTime, fromMinutes, parseTime, toMinutes } from "../../timeOfDay";
import type { ISODate, Session, TimeOfDay, Weekday } from "../types";
import type { BackendCalendarVisitDto } from "./mappers";

const MAX_HEATMAP_DAYS = 31;

/** Week window for session S: previous non-cancelled session's date (or S-7) .. day before S. */
export function weekWindowFromSessions(sessions: Session[], target: Session): { from: ISODate; to: ISODate } {
  const sDate = localDate(target.startsAt);
  const prev = sessions
    .filter((s) => s.status !== "cancelled" && localDate(s.startsAt) < sDate)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .pop();

  return {
    from: prev ? localDate(prev.startsAt) : addDays(sDate, -7),
    to: addDays(sDate, -1),
  };
}

/** Local date of the latest non-cancelled session on or before today, or null. */
export function latestSessionDateFromSessions(sessions: Session[], at: Date): ISODate | null {
  const today = localDate(at);
  const past = sessions
    .filter((s) => s.status !== "cancelled" && localDate(s.startsAt) <= today)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  return past.length > 0 ? localDate(past[past.length - 1].startsAt) : null;
}

export function findFirstSessionDate(therapyStartDate: ISODate, targetWeekday: Weekday): ISODate {
  let d = therapyStartDate;
  while (weekdayOf(d) !== targetWeekday) {
    d = addDays(d, 1);
  }
  return d;
}

export function enumerateDates(from: ISODate, to: ISODate, maxDays = MAX_HEATMAP_DAYS): ISODate[] {
  if (from > to) return [];
  const totalDays = daysBetween(from, to) + 1;
  const effectiveFrom = totalDays > maxDays ? addDays(to, -(maxDays - 1)) : from;
  const dates: ISODate[] = [];
  for (let d = effectiveFrom; d <= to; d = addDays(d, 1)) {
    dates.push(d);
  }
  return dates;
}

export function getMonthVisitRange(monthOrDate: string | undefined, at: Date): { rangeStart: ISODate; rangeEnd: ISODate } {
  const targetDate = monthOrDate
    ? monthOrDate.length === 7
      ? `${monthOrDate}-01`
      : monthOrDate
    : localDate(at);

  const [yStr, mStr] = targetDate.split("-");
  const firstOfMonth = `${yStr}-${mStr}-01`;
  return {
    rangeStart: addDays(firstOfMonth, -14),
    rangeEnd: addDays(firstOfMonth, 45),
  };
}

interface MinuteInterval {
  startMin: number;
  endMin: number;
  label: string;
}

function formatMinuteBound(totalMinutes: number): string {
  if (totalMinutes === 1440) return "24:00";
  return formatTime(fromMinutes(totalMinutes));
}

function visitMinuteInterval(dto: BackendCalendarVisitDto): MinuteInterval | null {
  const start = parseTime(localTime(dto.startsAt));
  if (!start) return null;
  const startMin = toMinutes(start);
  const duration = dto.durationMinutes ?? 50;
  const endMin = startMin + duration;
  return {
    startMin,
    endMin,
    label: `${formatTime(start)} – ${formatMinuteBound(endMin)}`,
  };
}

function intervalsOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && endA > startB;
}

function formatPatientTarget(patientAlias: string | null | undefined): string {
  const trimmed = patientAlias?.trim();
  return trimmed ? `pacjenta ${trimmed}` : "innego pacjenta";
}

export function findSingleVisitConflict(
  existingVisits: BackendCalendarVisitDto[],
  params: {
    date: ISODate;
    startTime: TimeOfDay;
    endTime: TimeOfDay;
    ignoredVisitId?: string;
  },
): string | null {
  const paramStartMin = toMinutes(params.startTime);
  const paramEndMin = toMinutes(params.endTime);

  for (const v of existingVisits) {
    if (v.status === "CANCELLED") continue;
    if (params.ignoredVisitId && v.id === params.ignoredVisitId) continue;
    if (localDate(v.startsAt) !== params.date) continue;

    const interval = visitMinuteInterval(v);
    if (!interval) continue;

    if (intervalsOverlap(paramStartMin, paramEndMin, interval.startMin, interval.endMin)) {
      return `W tym terminie odbywa się już wizyta ${formatPatientTarget(v.patientAlias)} (${interval.label}).`;
    }
  }
  return null;
}

export function findSeriesConflict(
  existingVisits: BackendCalendarVisitDto[],
  params: {
    startDate: ISODate;
    intervalWeeks: number;
    numberOfSessions: number;
    startTime: TimeOfDay;
    endTime: TimeOfDay;
    durationMinutes?: number;
  },
): string | null {
  const stepDays = params.intervalWeeks * 7;
  const paramStartMin = toMinutes(params.startTime);
  const paramEndMin =
    params.durationMinutes !== undefined
      ? paramStartMin + params.durationMinutes
      : toMinutes(params.endTime);

  for (let i = 0; i < params.numberOfSessions; i++) {
    const occurrenceDate = addDays(params.startDate, i * stepDays);
    for (const v of existingVisits) {
      if (v.status === "CANCELLED") continue;
      if (localDate(v.startsAt) !== occurrenceDate) continue;

      const interval = visitMinuteInterval(v);
      if (!interval) continue;

      if (intervalsOverlap(paramStartMin, paramEndMin, interval.startMin, interval.endMin)) {
        return `Wizyta cykliczna koliduje z zaplanowaną wizytą ${formatPatientTarget(v.patientAlias)} w dniu ${dayMonth(occurrenceDate)} ${occurrenceDate.slice(0, 4)} (${interval.label}).`;
      }
    }
  }
  return null;
}
