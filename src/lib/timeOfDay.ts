export interface TimeOfDay {
  hour: number;
  minute: number;
}

export function isValidTime(hour: unknown, minute: unknown): hour is number {
  return (
    typeof hour === "number" &&
    typeof minute === "number" &&
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59
  );
}

export function makeTimeOfDay(hour: number, minute: number): TimeOfDay {
  if (!isValidTime(hour, minute)) {
    throw new Error(`Invalid time of day: ${hour}:${minute}`);
  }
  return { hour, minute };
}

export function parseTime(raw: string): TimeOfDay | null {
  if (typeof raw !== "string") return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return isValidTime(hour, minute) ? { hour, minute } : null;
}

export function formatTime(t: TimeOfDay): string {
  const h = String(t.hour).padStart(2, "0");
  const m = String(t.minute).padStart(2, "0");
  return `${h}:${m}`;
}

export function toMinutes(t: TimeOfDay): number {
  return t.hour * 60 + t.minute;
}

export function fromMinutes(totalMinutes: number): TimeOfDay {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  return {
    hour: Math.floor(normalized / 60),
    minute: normalized % 60,
  };
}

export function isBefore(a: TimeOfDay, b: TimeOfDay): boolean {
  return toMinutes(a) < toMinutes(b);
}

export function timesOverlap(
  startA: TimeOfDay,
  endA: TimeOfDay,
  startB: TimeOfDay,
  endB: TimeOfDay
): boolean {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(endA) > toMinutes(startB);
}

export interface TimeValidationResult {
  valid: boolean;
  error?: string;
}

export function validateVisitTimes(
  start: TimeOfDay,
  end: TimeOfDay,
  options?: { minDurationMin?: number; maxDurationMin?: number }
): TimeValidationResult {
  if (!start || !end || !isValidTime(start.hour, start.minute) || !isValidTime(end.hour, end.minute)) {
    return { valid: false, error: "Nieprawidłowy format godziny." };
  }
  const startMin = toMinutes(start);
  const endMin = toMinutes(end);
  const minDur = options?.minDurationMin ?? 15;
  const maxDur = options?.maxDurationMin ?? 240;

  if (endMin <= startMin) {
    return {
      valid: false,
      error: "Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia.",
    };
  }

  const duration = endMin - startMin;
  if (duration < minDur) {
    return {
      valid: false,
      error: `Wizyta musi trwać co najmniej ${minDur} minut.`,
    };
  }

  if (duration > maxDur) {
    return {
      valid: false,
      error: `Wizyta nie może trwać dłużej niż ${maxDur / 60} godziny.`,
    };
  }

  return { valid: true };
}
