import type {
  HomeworkTask,
  ISODate,
  ISODateTime,
  PairingCode,
  Patient,
  PatientConfig,
  PatientDraft,
  PatientEmotion,
  SharedNote,
  Therapist,
  TimeOfDay,
} from "../types";
import { defaultSeed } from "./seed";

export interface SessionOverride {
  originalDate: ISODate;
  startsAt?: ISODateTime;
  cancelled?: boolean;
}
export interface MockMoment {
  patientId: string;
  occurredAt: ISODateTime;
  source: "watch" | "manual";
  emotions: string[];
  takenToSession: boolean;
}
export interface MockCompletion {
  patientId: string;
  taskId: string;
  at: ISODateTime;
}
export interface MockSharedNote extends SharedNote {
  patientId: string;
  sessionId: string;
}

export interface VisitOverride {
  originalDate: ISODate;
  cancelled?: boolean;
  patientId?: string;
  startTime?: TimeOfDay;
  endTime?: TimeOfDay;
}

export interface RecurringSeries {
  id: string;
  patientId: string;
  patientAlias: string;
  startDate: ISODate;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  everyWeeks: 1 | 2 | 3 | 4;
  overrides: Record<ISODate, VisitOverride>;
  createdAt: ISODateTime;
}

export interface SingleVisit {
  id: string;
  patientId: string;
  patientAlias: string;
  date: ISODate;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  createdAt: ISODateTime;
}

/** The whole mock database, persisted as one JSON value. */
export interface MockDb {
  version: 1;
  therapist: Therapist;
  credentials: { email: string; password: string };
  authTokens: string[];
  failedLogins: number;
  patients: Patient[];
  overrides: Record<string, SessionOverride[]>;
  pairing: Record<string, PairingCode>;
  draft: PatientDraft | null;
  nextAliasNumber: number;
  configs: Record<string, PatientConfig>;
  tasks: HomeworkTask[];
  completions: MockCompletion[];
  moments: MockMoment[];
  sharedNotes: MockSharedNote[];
  viewOpens: Record<string, ISODateTime>;
  singleVisits: SingleVisit[];
  recurringSeries: RecurringSeries[];
  emotions?: Record<string, PatientEmotion[]>;
}

export const STORAGE_KEY = "thelpy.mock.v1";

let memory: MockDb | null = null;

function ls(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Loads the DB; reseeds when missing or unparsable. Falls back to memory without window. */
export function loadDb(): MockDb {
  const s = ls();
  if (!s) {
    memory ??= defaultSeed();
    memory.singleVisits ??= [];
    memory.recurringSeries ??= [];
    memory.emotions ??= {};
    return memory;
  }
  const raw = s.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as MockDb;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.patients)) {
        parsed.singleVisits ??= [];
        parsed.recurringSeries ??= [];
        parsed.emotions ??= {};
        return parsed;
      }
    } catch {
      /* fall through to reseed */
    }
  }
  const fresh = defaultSeed();
  saveDb(fresh);
  return fresh;
}

export function saveDb(db: MockDb): void {
  const s = ls();
  if (!s) {
    memory = db;
    return;
  }
  s.setItem(STORAGE_KEY, JSON.stringify(db));
}
