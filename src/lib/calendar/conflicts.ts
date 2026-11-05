import type { ISODate, TimeOfDay } from "../api/types";
import type { MockDb } from "../api/mock/store";
import { dayMonth } from "../format/polish";
import { addDays, daysBetween, weekdayOf } from "../time";
import { formatTime, timesOverlap } from "../timeOfDay";

export { timesOverlap };

export interface ConflictResult {
  conflict: true;
  message: string;
  conflictingDate: ISODate;
  conflictingPatientAlias: string;
  conflictingStartTime: TimeOfDay;
  conflictingEndTime: TimeOfDay;
}

/**
 * Checks if a single visit occurrence on `date` overlapping with [startTime, endTime)
 * collides with any existing single visit or recurring series occurrence in the database.
 */
export function checkSingleVisitConflict(
  db: MockDb,
  params: {
    date: ISODate;
    startTime: TimeOfDay;
    endTime: TimeOfDay;
    ignoredVisitId?: string;
  }
): ConflictResult | null {
  for (const sv of db.singleVisits ?? []) {
    if (params.ignoredVisitId && sv.id === params.ignoredVisitId) continue;
    if (sv.date === params.date && timesOverlap(params.startTime, params.endTime, sv.startTime, sv.endTime)) {
      return {
        conflict: true,
        message: `W tym terminie odbywa się już wizyta pacjenta ${sv.patientAlias} (${formatTime(sv.startTime)} – ${formatTime(sv.endTime)}).`,
        conflictingDate: sv.date,
        conflictingPatientAlias: sv.patientAlias,
        conflictingStartTime: sv.startTime,
        conflictingEndTime: sv.endTime,
      };
    }
  }

  for (const series of db.recurringSeries ?? []) {
    if (params.date < series.startDate) continue;
    const stepDays = series.everyWeeks * 7;
    const diff = daysBetween(series.startDate, params.date);
    if (diff % stepDays !== 0) continue;

    const occurrenceId = `${series.id}:${params.date}`;
    if (params.ignoredVisitId && occurrenceId === params.ignoredVisitId) continue;

    const override = series.overrides?.[params.date];
    if (override?.cancelled) continue;

    const sStart = override?.startTime ?? series.startTime;
    const sEnd = override?.endTime ?? series.endTime;

    if (timesOverlap(params.startTime, params.endTime, sStart, sEnd)) {
      let pAlias = series.patientAlias;
      if (override?.patientId && override.patientId !== series.patientId) {
        const p = db.patients?.find((x) => x.id === override.patientId);
        if (p) pAlias = p.alias;
      }
      return {
        conflict: true,
        message: `W tym terminie odbywa się już wizyta cykliczna pacjenta ${pAlias} (${formatTime(sStart)} – ${formatTime(sEnd)}).`,
        conflictingDate: params.date,
        conflictingPatientAlias: pAlias,
        conflictingStartTime: sStart,
        conflictingEndTime: sEnd,
      };
    }
  }

  return null;
}

/**
 * Checks if a new recurring series collides with:
 * 1. Any existing single visit on any of its future occurrence dates.
 * 2. Any existing recurring series that overlaps in hours and meets on future dates.
 */
export function checkRecurringSeriesConflict(
  db: MockDb,
  params: {
    startDate: ISODate;
    everyWeeks: 1 | 2 | 3 | 4;
    startTime: TimeOfDay;
    endTime: TimeOfDay;
  }
): ConflictResult | null {
  const stepDays = params.everyWeeks * 7;

  for (const sv of db.singleVisits ?? []) {
    if (sv.date < params.startDate) continue;
    const diff = daysBetween(params.startDate, sv.date);
    if (diff % stepDays !== 0) continue;

    if (timesOverlap(params.startTime, params.endTime, sv.startTime, sv.endTime)) {
      return {
        conflict: true,
        message: `Wizyta cykliczna koliduje z zaplanowaną wizytą pacjenta ${sv.patientAlias} w dniu ${dayMonth(sv.date)} ${sv.date.slice(0, 4)} (${formatTime(sv.startTime)} – ${formatTime(sv.endTime)}).`,
        conflictingDate: sv.date,
        conflictingPatientAlias: sv.patientAlias,
        conflictingStartTime: sv.startTime,
        conflictingEndTime: sv.endTime,
      };
    }
  }

  for (const series of db.recurringSeries ?? []) {
    if (weekdayOf(params.startDate) !== weekdayOf(series.startDate)) continue;

    for (const [overrideDate, ov] of Object.entries(series.overrides ?? {})) {
      if (ov.cancelled) continue;
      if (overrideDate < params.startDate) continue;
      const diff = daysBetween(params.startDate, overrideDate);
      if (diff % stepDays !== 0) continue;

      const ovStart = ov.startTime ?? series.startTime;
      const ovEnd = ov.endTime ?? series.endTime;

      if (timesOverlap(params.startTime, params.endTime, ovStart, ovEnd)) {
        let pAlias = series.patientAlias;
        if (ov.patientId && ov.patientId !== series.patientId) {
          const p = db.patients?.find((x) => x.id === ov.patientId);
          if (p) pAlias = p.alias;
        }
        return {
          conflict: true,
          message: `Wizyta cykliczna koliduje ze zmodyfikowaną wizytą pacjenta ${pAlias} w dniu ${dayMonth(overrideDate)} ${overrideDate.slice(0, 4)} (${formatTime(ovStart)} – ${formatTime(ovEnd)}).`,
          conflictingDate: overrideDate,
          conflictingPatientAlias: pAlias,
          conflictingStartTime: ovStart,
          conflictingEndTime: ovEnd,
        };
      }
    }

    if (!timesOverlap(params.startTime, params.endTime, series.startTime, series.endTime)) continue;

    const maxWeeks = 52;
    const maxOccurrences = Math.floor(maxWeeks / params.everyWeeks);

    for (let k = 0; k <= maxOccurrences; k++) {
      const dateK = addDays(params.startDate, k * stepDays);
      if (dateK < series.startDate) continue;

      const diffExisting = daysBetween(series.startDate, dateK);
      if (diffExisting % (series.everyWeeks * 7) !== 0) continue;

      const override = series.overrides?.[dateK];
      if (override?.cancelled) continue;

      const sStart = override?.startTime ?? series.startTime;
      const sEnd = override?.endTime ?? series.endTime;

      if (timesOverlap(params.startTime, params.endTime, sStart, sEnd)) {
        const freqStr = series.everyWeeks === 1 ? "co 1 tydzień" : `co ${series.everyWeeks} tygodnie`;
        let pAlias = series.patientAlias;
        if (override?.patientId && override.patientId !== series.patientId) {
          const p = db.patients?.find((x) => x.id === override.patientId);
          if (p) pAlias = p.alias;
        }
        return {
          conflict: true,
          message: `Wizyta cykliczna koliduje z inną wizytą cykliczną pacjenta ${pAlias} (${freqStr}) w dniu ${dayMonth(dateK)} ${dateK.slice(0, 4)} (${formatTime(sStart)} – ${formatTime(sEnd)}).`,
          conflictingDate: dateK,
          conflictingPatientAlias: pAlias,
          conflictingStartTime: sStart,
          conflictingEndTime: sEnd,
        };
      }
    }
  }

  return null;
}
