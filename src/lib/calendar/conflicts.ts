import type { ISODate } from "../api/types";
import type { MockDb } from "../api/mock/store";
import { dayMonth } from "../format/polish";
import { addDays, daysBetween, weekdayOf } from "../time";

/** Check if two time intervals [startA, endA) and [startB, endB) overlap. */
export function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

export interface ConflictResult {
  conflict: true;
  message: string;
  conflictingDate: ISODate;
  conflictingPatientAlias: string;
  conflictingStartTime: string;
  conflictingEndTime: string;
}

/**
 * Checks if a single visit occurrence on `date` overlapping with [startTime, endTime)
 * collides with any existing single visit or recurring series occurrence in the database.
 */
export function checkSingleVisitConflict(
  db: MockDb,
  params: {
    date: ISODate;
    startTime: string;
    endTime: string;
    ignoredVisitId?: string;
  }
): ConflictResult | null {
  // 1. Sprawdzamy wizyty jednorazowe
  for (const sv of db.singleVisits ?? []) {
    if (params.ignoredVisitId && sv.id === params.ignoredVisitId) continue;
    if (sv.date === params.date && timesOverlap(params.startTime, params.endTime, sv.startTime, sv.endTime)) {
      return {
        conflict: true,
        message: `W tym terminie odbywa się już wizyta pacjenta ${sv.patientAlias} (${sv.startTime} – ${sv.endTime}).`,
        conflictingDate: sv.date,
        conflictingPatientAlias: sv.patientAlias,
        conflictingStartTime: sv.startTime,
        conflictingEndTime: sv.endTime,
      };
    }
  }

  // 2. Sprawdzamy wystąpienia serii cyklicznych w tym dniu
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
        message: `W tym terminie odbywa się już wizyta cykliczna pacjenta ${pAlias} (${sStart} – ${sEnd}).`,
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
    startTime: string;
    endTime: string;
  }
): ConflictResult | null {
  const stepDays = params.everyWeeks * 7;

  // 1. Sprawdzamy kolizję z wizytami jednorazowymi
  for (const sv of db.singleVisits ?? []) {
    if (sv.date < params.startDate) continue;
    const diff = daysBetween(params.startDate, sv.date);
    if (diff % stepDays !== 0) continue;

    if (timesOverlap(params.startTime, params.endTime, sv.startTime, sv.endTime)) {
      return {
        conflict: true,
        message: `Wizyta cykliczna koliduje z zaplanowaną wizytą pacjenta ${sv.patientAlias} w dniu ${dayMonth(sv.date)} ${sv.date.slice(0, 4)} (${sv.startTime} – ${sv.endTime}).`,
        conflictingDate: sv.date,
        conflictingPatientAlias: sv.patientAlias,
        conflictingStartTime: sv.startTime,
        conflictingEndTime: sv.endTime,
      };
    }
  }

  // 2. Sprawdzamy kolizję z istniejącymi seriami cyklicznymi
  for (const series of db.recurringSeries ?? []) {
    // Jeśli dzień tygodnia jest inny, serie nigdy się nie spotkają w tym samym dniu
    if (weekdayOf(params.startDate) !== weekdayOf(series.startDate)) continue;

    // Sprawdzamy najpierw ewentualne modyfikacje (overrides) istniejącej serii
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
          message: `Wizyta cykliczna koliduje ze zmodyfikowaną wizytą pacjenta ${pAlias} w dniu ${dayMonth(overrideDate)} ${overrideDate.slice(0, 4)} (${ovStart} – ${ovEnd}).`,
          conflictingDate: overrideDate,
          conflictingPatientAlias: pAlias,
          conflictingStartTime: ovStart,
          conflictingEndTime: ovEnd,
        };
      }
    }

    // Jeśli bazowe godziny nie nachodzą na siebie, domyślne terminy serii nie kolidują
    if (!timesOverlap(params.startTime, params.endTime, series.startTime, series.endTime)) continue;

    // Godziny bazowe nachodzą na siebie i dni tygodnia są takie same!
    // Szukamy najwcześniejszego wspólnego terminu w przyszłości (do 52 tygodni wprzód).
    const maxWeeks = 52;
    const maxOccurrences = Math.floor(maxWeeks / params.everyWeeks);

    for (let k = 0; k <= maxOccurrences; k++) {
      const dateK = addDays(params.startDate, k * stepDays);
      if (dateK < series.startDate) continue;

      const diffExisting = daysBetween(series.startDate, dateK);
      if (diffExisting % (series.everyWeeks * 7) !== 0) continue;

      // Ten dzień jest terminem obu serii!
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
          message: `Wizyta cykliczna koliduje z inną wizytą cykliczną pacjenta ${pAlias} (${freqStr}) w dniu ${dayMonth(dateK)} ${dateK.slice(0, 4)} (${sStart} – ${sEnd}).`,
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
