import { addDays, localDate, toISO, weekdayOf } from "../../time";
import type { ISODateTime, PairingCode, PatientDraft, ScheduleRule, SharedNote, Therapist } from "../types";

const STORAGE_PREFIX = "thelpy.http.fallback.v1.";
const DRAFT_KEY = `${STORAGE_PREFIX}draft`;
const ACTIVE_HTTP_DRAFT_ID_KEY = `${STORAGE_PREFIX}activeHttpDraftId`;
const SCHEDULES_KEY = `${STORAGE_PREFIX}schedules`;
const VIEW_OPENS_KEY = `${STORAGE_PREFIX}viewOpens`;
const SHARED_NOTES_KEY = `${STORAGE_PREFIX}sharedNotes`;
const THERAPIST_PROFILE_KEY = `${STORAGE_PREFIX}therapistProfile`;

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const DAY_MS = 86_400_000;

interface StoredSharedNote extends SharedNote {
  patientId: string;
  sessionId: string;
}

function getStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, fallback: T): T {
  const storage = getStorage();
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota / privacy errors */
  }
}

function removeKey(key: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function randomString(alphabet: string, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function createPairingCode(at: Date): PairingCode {
  return {
    code: randomString(CODE_ALPHABET, 6),
    createdAt: toISO(at),
    expiresAt: toISO(new Date(at.getTime() + DAY_MS)),
    usedAt: null,
  };
}

function firstMondayAfter(at: Date): string {
  let d = addDays(localDate(at), 1);
  while (weekdayOf(d) !== 1) d = addDays(d, 1);
  return d;
}

export function defaultNewPatientDefaults(at: Date): PatientDraft["defaults"] {
  return {
    therapyStartDate: firstMondayAfter(at),
    schedule: { weekday: 1, time: "10:00", frequency: "weekly", lengthMinutes: 50 },
  };
}

export function getActiveHttpDraftId(): string | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage.getItem(ACTIVE_HTTP_DRAFT_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveHttpDraftId(draftId: string): void {
  try {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(ACTIVE_HTTP_DRAFT_ID_KEY, draftId);
    }
  } catch {
    /* ignore */
  }
}

export function clearActiveHttpDraftId(): void {
  try {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(ACTIVE_HTTP_DRAFT_ID_KEY);
    }
  } catch {
    /* ignore */
  }
}

/**
 * Local fallback for patients.getDraft(): avoids polluting H2 DB on every visit/StrictMode mount.
 * Idempotent while the draft exists and its pairing code has not expired.
 */
export function getOrCreateFallbackDraft(at: Date): PatientDraft {
  const existing = readJson<PatientDraft | null>(DRAFT_KEY, null);
  if (existing) {
    const expired = new Date(existing.code.expiresAt).getTime() <= at.getTime();
    if (expired || existing.alias !== "") {
      const normalized: PatientDraft = {
        ...existing,
        alias: "",
        code: expired ? createPairingCode(at) : existing.code,
      };
      writeJson(DRAFT_KEY, normalized);
      return structuredClone(normalized);
    }
    return structuredClone(existing);
  }

  const draft: PatientDraft = {
    id: `d-${randomString("abcdefghijklmnopqrstuvwxyz0123456789", 8)}`,
    alias: "",
    code: createPairingCode(at),
    defaults: {
      therapyStartDate: firstMondayAfter(at),
      schedule: { weekday: 1, time: "10:00", frequency: "weekly", lengthMinutes: 50 },
    },
  };
  writeJson(DRAFT_KEY, draft);
  return structuredClone(draft);
}

export function clearFallbackDraft(): void {
  removeKey(DRAFT_KEY);
}

export function getFallbackSchedule(patientId: string): ScheduleRule | null {
  const map = readJson<Record<string, ScheduleRule>>(SCHEDULES_KEY, {});
  const found = map[patientId];
  return found ? { ...found } : null;
}

export function saveFallbackSchedule(patientId: string, schedule: ScheduleRule): void {
  const map = readJson<Record<string, ScheduleRule>>(SCHEDULES_KEY, {});
  map[patientId] = { ...schedule };
  writeJson(SCHEDULES_KEY, map);
}

export function removeFallbackSchedule(patientId: string): void {
  const map = readJson<Record<string, ScheduleRule>>(SCHEDULES_KEY, {});
  delete map[patientId];
  writeJson(SCHEDULES_KEY, map);
}

export function recordFallbackViewOpened(sessionId: string, at: Date): void {
  const map = readJson<Record<string, ISODateTime>>(VIEW_OPENS_KEY, {});
  if (!map[sessionId]) {
    map[sessionId] = toISO(at);
    writeJson(VIEW_OPENS_KEY, map);
  }
}

/**
 * Local fallback for live SharedNote in SessionView (not yet supported by backend).
 * Returns null unless a note was locally seeded for tests.
 */
export function getFallbackSharedNote(patientId: string, sessionId: string, at: Date): SharedNote | null {
  const notes = readJson<StoredSharedNote[]>(SHARED_NOTES_KEY, []);
  const t = at.getTime();
  const match = notes.find(
    (n) =>
      n.patientId === patientId &&
      n.sessionId === sessionId &&
      new Date(n.sharedAt).getTime() <= t &&
      t < new Date(n.visibleUntil).getTime(),
  );
  if (!match) return null;
  return {
    sharedAt: match.sharedAt,
    visibleUntil: match.visibleUntil,
    sections: structuredClone(match.sections),
  };
}

export function getFallbackTherapistProfile(): Partial<Therapist> | null {
  return readJson<Partial<Therapist> | null>(THERAPIST_PROFILE_KEY, null);
}

export function saveFallbackTherapistProfile(profile: Partial<Therapist>): void {
  const current = getFallbackTherapistProfile() || {};
  writeJson(THERAPIST_PROFILE_KEY, { ...current, ...profile });
}
