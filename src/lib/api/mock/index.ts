import { clearSessionCookie, readSessionCookie, writeSessionCookie } from "../../auth/cookie";
import { CUSTOM_SECTION_ICON, DEFAULT_NOTE_SECTIONS, MAX_NOTE_SECTIONS } from "../../catalog/noteSections";
import { now } from "../../clock";
import { localDate, toISO } from "../../time";
import type { ApiClient } from "../client";
import { ApiError } from "../errors";
import type {
  HomeworkTask,
  HomeworkTaskInput,
  PairingCode,
  PatientConfigInput,
  PatientDraft,
  ScheduleRule,
} from "../types";
import {
  WEEKDAY_SHORTS,
  firstMondayAfter,
  latestSessionDate,
  orderSummaries,
  orderTasks,
  sessionView,
  stressView,
  taskProgress,
  summarize,
  upcomingSessions,
} from "./derive";
import { defaultConfig } from "./seed";
import { loadDb, saveDb, type MockDb } from "./store";

export const MOCK_LATENCY_MS = 150;
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const DAY_MS = 86_400_000;

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function randomString(alphabet: string, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export function newPairingCode(at: Date): PairingCode {
  return {
    code: randomString(CODE_ALPHABET, 6),
    createdAt: toISO(at),
    expiresAt: toISO(new Date(at.getTime() + DAY_MS)),
    usedAt: null,
  };
}

export function newDraft(db: MockDb, at: Date): PatientDraft {
  const n = db.nextAliasNumber;
  db.nextAliasNumber = n + 1;
  return {
    id: "d-" + String(n).padStart(2, "0"),
    alias: "P-" + String(n).padStart(2, "0"),
    code: newPairingCode(at),
    defaults: {
      therapyStartDate: firstMondayAfter(at),
      schedule: { weekday: 1, time: "10:00", frequency: "weekly", lengthMinutes: 50 },
    },
  };
}

/** Runs one call: latency, load, work, save, structuredClone the result. */
async function run<T>(work: (db: MockDb, at: Date) => T, write = false): Promise<T> {
  await delay(MOCK_LATENCY_MS);
  const db = loadDb();
  const result = work(db, now());
  if (write) saveDb(db);
  return result === undefined ? result : structuredClone(result);
}

function findPatient(db: MockDb, patientId: string) {
  const p = db.patients.find((x) => x.id === patientId);
  if (!p) throw new ApiError("not_found", "patient " + patientId);
  return p;
}

function findTask(db: MockDb, patientId: string, taskId: string): HomeworkTask {
  const t = db.tasks.find((x) => x.id === taskId && x.patientId === patientId);
  if (!t) throw new ApiError("not_found", "task " + taskId);
  return t;
}

const TIME_RE = /^\d{2}:\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateSchedule(rule: ScheduleRule) {
  if (![1, 2, 3, 4, 5, 6, 7].includes(rule.weekday)) throw new ApiError("validation", "weekday");
  if (!TIME_RE.test(rule.time)) throw new ApiError("validation", "time");
  if (rule.frequency !== "weekly" && rule.frequency !== "biweekly") throw new ApiError("validation", "frequency");
  if (!(rule.lengthMinutes > 0)) throw new ApiError("validation", "lengthMinutes");
}

function normalizeTask(input: HomeworkTaskInput): HomeworkTaskInput {
  const title = input.title.trim();
  if (!title) throw new ApiError("validation", "title");
  if (!TIME_RE.test(input.reminder)) throw new ApiError("validation", "reminder");
  if (input.kind === "recurring") {
    const days = WEEKDAY_SHORTS.filter((d) => input.days.includes(d));
    if (days.length === 0) throw new ApiError("validation", "days");
    return { title, description: input.description, kind: "recurring", days, due: null, reminder: input.reminder };
  }
  if (!input.due || !DATE_RE.test(input.due)) throw new ApiError("validation", "due");
  return { title, description: input.description, kind: "once", days: [], due: input.due, reminder: input.reminder };
}

function validateConfig(input: PatientConfigInput) {
  if (input.noteSections.length > MAX_NOTE_SECTIONS) throw new ApiError("validation", "too many sections");
  for (const d of DEFAULT_NOTE_SECTIONS) {
    if (!input.noteSections.some((s) => s.id === d.id && s.kind === "default"))
      throw new ApiError("validation", "default section removed");
  }
  for (const s of input.noteSections) {
    if (!s.title.trim()) throw new ApiError("validation", "empty section title");
  }
}

export function createMockApi(): ApiClient {
  return {
    auth: {
      login: (email, password) =>
        run((db) => {
          const ok =
            email.trim().toLowerCase() === db.credentials.email.toLowerCase() && password === db.credentials.password;
          if (!ok) {
            db.failedLogins += 1;
            return { ok: false as const, error: "invalid_credentials" as const };
          }
          const token = "mock." + randomString("abcdefghijklmnopqrstuvwxyz0123456789", 24);
          db.authTokens.push(token);
          db.failedLogins = 0;
          writeSessionCookie(token);
          return { ok: true as const, therapist: db.therapist };
        }, true),
      logout: () =>
        run((db) => {
          const token = readSessionCookie();
          db.authTokens = db.authTokens.filter((t) => t !== token);
          clearSessionCookie();
        }, true),
      me: () =>
        run((db) => {
          const token = readSessionCookie();
          return token && db.authTokens.includes(token) ? db.therapist : null;
        }),
      demoCredentials: () => ({ email: "m.wisniewska@centrum-spokoj.pl", password: "hasło-przykładowe" }),
    },

    patients: {
      list: () => run((db, at) => orderSummaries(db.patients.map((p) => summarize(db, p, at)))),
      get: (patientId) =>
        run((db, at) => {
          const p = db.patients.find((x) => x.id === patientId);
          return p ? summarize(db, p, at) : null;
        }),
      getDraft: () =>
        run((db, at) => {
          if (!db.draft) db.draft = newDraft(db, at);
          else if (new Date(db.draft.code.expiresAt).getTime() <= at.getTime()) db.draft.code = newPairingCode(at);
          return db.draft;
        }, true),
      create: (input) =>
        run((db, at) => {
          const draft = db.draft;
          if (!draft || draft.id !== input.draftId) throw new ApiError("conflict", "draft is gone");
          if (!DATE_RE.test(input.therapyStartDate)) throw new ApiError("validation", "therapyStartDate");
          validateSchedule(input.schedule);
          const alias = input.alias.trim() || draft.alias;
          const id = alias.toLowerCase().replace(/\s+/g, "-");
          if (db.patients.some((p) => p.id === id)) throw new ApiError("conflict", "alias taken");
          const patient = {
            id,
            alias,
            status: "pending" as const,
            createdAt: toISO(at),
            therapyStartDate: input.therapyStartDate,
            schedule: { ...input.schedule },
            appLinkedAt: null,
            endedAt: null,
          };
          db.patients.push(patient);
          db.pairing[id] = { ...draft.code };
          db.configs[id] = defaultConfig(id, toISO(at));
          db.draft = null;
          return patient;
        }, true),
      endTherapy: (patientId) =>
        run((db, at) => {
          const p = findPatient(db, patientId);
          p.status = "ended";
          p.endedAt = toISO(at);
          db.moments = db.moments.filter((m) => m.patientId !== patientId);
          db.completions = db.completions.filter((c) => c.patientId !== patientId);
          db.sharedNotes = db.sharedNotes.filter((n) => n.patientId !== patientId);
        }, true),
    },

    pairing: {
      get: (patientId) =>
        run((db) => {
          findPatient(db, patientId);
          return db.pairing[patientId] ?? null;
        }),
      regenerate: (patientId) =>
        run((db, at) => {
          const p = findPatient(db, patientId);
          if (p.status !== "pending") throw new ApiError("conflict", "patient already linked");
          db.pairing[patientId] = newPairingCode(at);
          return db.pairing[patientId];
        }, true),
    },

    config: {
      get: (patientId) =>
        run((db, at) => {
          findPatient(db, patientId);
          db.configs[patientId] ??= defaultConfig(patientId, toISO(at));
          return db.configs[patientId];
        }),
      save: (patientId, input) =>
        run((db, at) => {
          findPatient(db, patientId);
          validateConfig(input);
          db.configs[patientId] = {
            patientId,
            widgets: { ...input.widgets },
            noteSections: input.noteSections.map((s) => ({
              id: s.id,
              title: s.title.trim(),
              kind: s.kind,
              icon: s.kind === "custom" ? s.icon || CUSTOM_SECTION_ICON : s.icon,
            })),
            updatedAt: toISO(at),
          };
          return db.configs[patientId];
        }, true),
    },

    sessions: {
      upcoming: (patientId, limit) =>
        run((db, at) => {
          const p = findPatient(db, patientId);
          return p.status === "ended" ? [] : upcomingSessions(db, p, at).slice(0, limit);
        }),
      getView: (patientId) => run((db, at) => sessionView(db, findPatient(db, patientId), at)),
      recordViewOpened: (patientId, sessionId) =>
        run((db, at) => {
          findPatient(db, patientId);
          db.viewOpens[sessionId] ??= toISO(at);
        }, true),
    },

    stress: {
      getView: (patientId) => run((db, at) => stressView(db, findPatient(db, patientId), at)),
    },

    homework: {
      list: (patientId) =>
        run((db) => {
          findPatient(db, patientId);
          return orderTasks(db.tasks.filter((t) => t.patientId === patientId));
        }),
      create: (patientId, input) =>
        run((db, at) => {
          const p = findPatient(db, patientId);
          const v = normalizeTask(input);
          const task: HomeworkTask = {
            id: "t-" + randomString("abcdefghijklmnopqrstuvwxyz0123456789", 8),
            patientId,
            ...v,
            icon: "task_alt",
            status: "active",
            agreedOn: latestSessionDate(db, p, at) ?? localDate(at),
            doneMeta: null,
            updatedAt: toISO(at),
          };
          db.tasks.push(task);
          return task;
        }, true),
      update: (patientId, taskId, input) =>
        run((db, at) => {
          const t = findTask(db, patientId, taskId);
          Object.assign(t, normalizeTask(input), { updatedAt: toISO(at) });
          return t;
        }, true),
      restore: (patientId, taskId) =>
        run((db, at) => {
          const t = findTask(db, patientId, taskId);
          t.status = "active";
          t.doneMeta = null;
          t.updatedAt = toISO(at);
          return t;
        }, true),
      getProgress: (patientId) => run((db, at) => taskProgress(db, findPatient(db, patientId), at)),
    },
  };
}
