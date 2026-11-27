import { clearSessionCookie, readSessionCookie, writeSessionCookie } from "../../auth/cookie";
import { CUSTOM_SECTION_ICON, DEFAULT_NOTE_SECTIONS, MAX_NOTE_SECTIONS } from "../../catalog/noteSections";
import { now } from "../../clock";
import { checkRecurringSeriesConflict, checkSingleVisitConflict } from "../../calendar/conflicts";
import { addDays, daysBetween, localDate, toISO, weekdayOf } from "../../time";
import { formatTime, fromMinutes, parseTime, toMinutes, validateVisitTimes } from "../../timeOfDay";
import type { ApiClient } from "../client";
import { ApiError } from "../errors";
import type {
  CalendarVisit,
  CreateVisitInput,
  UpdateVisitInput,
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
import { defaultConfig, defaultEmotions } from "./seed";
import { loadDb, saveDb, type MockDb, type RecurringSeries, type SingleVisit } from "./store";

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
    alias: "",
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
      loginGoogle: (input) =>
        run((db) => {
          const token = "mock.google." + randomString("abcdefghijklmnopqrstuvwxyz0123456789", 24);
          db.authTokens.push(token);
          db.failedLogins = 0;
          writeSessionCookie(token);

          const existing = db.therapist;
          db.therapist = {
            ...existing,
            email: input.email.trim(),
            firstName: input.name.trim() || existing.firstName,
            lastName: input.surname.trim() || existing.lastName,
            name: `${input.name.trim()} ${input.surname.trim()}`.trim() || existing.name,
          };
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
      updateProfile: (input) =>
        run((db) => {
          const firstName = input.firstName.trim();
          const lastName = input.lastName.trim();
          const title = input.title?.trim() || "";
          const center = input.center !== undefined ? input.center.trim() : db.therapist.center;
          const nameParts = [title, firstName, lastName]
            .filter((x) => Boolean(x && x.trim() && x.trim().toLowerCase() !== "brak"))
            .join(" ")
            .trim();
          db.therapist = {
            ...db.therapist,
            firstName,
            lastName,
            title,
            name: nameParts || db.therapist.name,
            center,
          };
          return db.therapist;
        }, true),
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
          if (!draft || draft.id !== input.draftId) {
            throw new ApiError("conflict", "Sesja tworzenia pacjenta wygasła. Odśwież stronę.");
          }
          if (!DATE_RE.test(input.therapyStartDate)) throw new ApiError("validation", "therapyStartDate");
          const alias = input.alias.trim() || draft.alias.trim();
          if (!alias) throw new ApiError("validation", "alias");
          const id = alias.toLowerCase().replace(/\s+/g, "-");
          if (db.patients.some((p) => p.id === id)) {
            throw new ApiError("conflict", `Pacjent o pseudonimie „${alias}” już istnieje.`);
          }

          db.singleVisits ??= [];
          db.recurringSeries ??= [];
          const createdAt = toISO(at);

          if (input.schedule) {
            validateSchedule(input.schedule);
            const startTime = parseTime(input.schedule.time);
            if (!startTime) throw new ApiError("validation", "time");
            const endMin = toMinutes(startTime) + input.schedule.lengthMinutes;
            const endTime = endMin >= 1440 ? { hour: 23, minute: 59 } : fromMinutes(endMin);

            let firstSessionDate = input.therapyStartDate;
            while (weekdayOf(firstSessionDate) !== input.schedule.weekday) {
              firstSessionDate = addDays(firstSessionDate, 1);
            }
            const everyWeeks: 1 | 2 = input.schedule.frequency === "biweekly" ? 2 : 1;

            const conflict = checkRecurringSeriesConflict(db, {
              startDate: firstSessionDate,
              everyWeeks,
              startTime,
              endTime,
            });
            if (conflict) {
              throw new ApiError("conflict", conflict.message);
            }

            db.recurringSeries.push({
              id: `s-${id}`,
              patientId: id,
              patientAlias: alias,
              startDate: firstSessionDate,
              startTime,
              endTime,
              everyWeeks,
              overrides: {},
              createdAt,
            });
          }

          const patient = {
            id,
            alias,
            status: "pending" as const,
            createdAt,
            therapyStartDate: input.therapyStartDate,
            schedule: input.schedule ? { ...input.schedule } : null,
            appLinkedAt: null,
            endedAt: null,
          };
          db.patients.push(patient);
          db.pairing[id] = { ...draft.code };
          db.configs[id] = defaultConfig(id, createdAt);
          db.emotions ??= {};
          db.emotions[id] = defaultEmotions(id);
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
      delete: (patientId) =>
        run((db) => {
          findPatient(db, patientId);
          db.patients = db.patients.filter((p) => p.id !== patientId);
          delete db.configs[patientId];
          if (db.emotions) delete db.emotions[patientId];
          delete db.pairing[patientId];
          db.tasks = db.tasks.filter((t) => t.patientId !== patientId);
          db.completions = db.completions.filter((c) => c.patientId !== patientId);
          db.moments = db.moments.filter((m) => m.patientId !== patientId);
          db.sharedNotes = db.sharedNotes.filter((n) => n.patientId !== patientId);
          db.singleVisits = (db.singleVisits ?? []).filter((v) => v.patientId !== patientId);
          db.recurringSeries = (db.recurringSeries ?? []).filter((s) => s.patientId !== patientId);
          if (db.overrides) delete db.overrides[patientId];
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
      saveWidgets: (patientId, widgets) =>
        run((db, at) => {
          findPatient(db, patientId);
          const current = db.configs[patientId] ?? defaultConfig(patientId, toISO(at));
          db.configs[patientId] = {
            ...current,
            widgets: { ...widgets },
            updatedAt: toISO(at),
          };
          return db.configs[patientId];
        }, true),
      saveNoteSections: (patientId, noteSections) =>
        run((db, at) => {
          findPatient(db, patientId);
          const current = db.configs[patientId] ?? defaultConfig(patientId, toISO(at));
          const nextInput: PatientConfigInput = { widgets: current.widgets, noteSections };
          validateConfig(nextInput);
          db.configs[patientId] = {
            ...current,
            noteSections: noteSections.map((s) => ({
              id: s.id,
              title: s.title.trim(),
              kind: s.kind,
              icon: s.kind === "custom" ? s.icon || CUSTOM_SECTION_ICON : s.icon,
            })),
            updatedAt: toISO(at),
          };
          return db.configs[patientId];
        }, true),
      getEmotions: (patientId) =>
        run((db) => {
          findPatient(db, patientId);
          db.emotions ??= {};
          db.emotions[patientId] ??= defaultEmotions(patientId);
          return db.emotions[patientId];
        }),
      saveEmotions: (patientId, emotions) =>
        run((db) => {
          findPatient(db, patientId);
          db.emotions ??= {};
          db.emotions[patientId] = structuredClone(emotions);
          return db.emotions[patientId];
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

    visits: {
      list: (monthOrDate?: string) =>
        run((db, at) => {
          db.singleVisits ??= [];
          db.recurringSeries ??= [];

          const targetDate = monthOrDate
            ? monthOrDate.length === 7
              ? `${monthOrDate}-01`
              : monthOrDate
            : localDate(at);

          const [yStr, mStr] = targetDate.split("-");
          const firstOfMonth = `${yStr}-${mStr}-01`;
          const rangeStart = addDays(firstOfMonth, -14);
          const rangeEnd = addDays(firstOfMonth, 45);

          const result: CalendarVisit[] = [];

          for (const sv of db.singleVisits) {
            if (sv.date >= rangeStart && sv.date <= rangeEnd) {
              result.push({
                id: sv.id,
                patientId: sv.patientId,
                patientAlias: sv.patientAlias,
                date: sv.date,
                startTime: sv.startTime,
                endTime: sv.endTime,
                createdAt: sv.createdAt,
              });
            }
          }

          for (const series of db.recurringSeries) {
            const stepDays = series.everyWeeks * 7;
            if (series.startDate > rangeEnd) continue;

            let cur = series.startDate;
            if (cur < rangeStart) {
              const diff = daysBetween(cur, rangeStart);
              const steps = Math.floor(diff / stepDays);
              cur = addDays(cur, Math.max(0, steps) * stepDays);
              while (cur < rangeStart) {
                cur = addDays(cur, stepDays);
              }
            }

            while (cur <= rangeEnd) {
              const override = series.overrides?.[cur];
              if (!override?.cancelled) {
                let pAlias = series.patientAlias;
                let pId = series.patientId;
                if (override?.patientId && override.patientId !== pId) {
                  const p = db.patients.find((x) => x.id === override.patientId);
                  if (p) {
                    pAlias = p.alias;
                    pId = p.id;
                  }
                }

                result.push({
                  id: `${series.id}:${cur}`,
                  patientId: pId,
                  patientAlias: pAlias,
                  date: cur,
                  startTime: override?.startTime ?? series.startTime,
                  endTime: override?.endTime ?? series.endTime,
                  createdAt: series.createdAt,
                  seriesId: series.id,
                });
              }
              cur = addDays(cur, stepDays);
            }
          }

          return result.sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return toMinutes(a.startTime) - toMinutes(b.startTime);
          });
        }),

      create: (input: CreateVisitInput) =>
        run((db, at) => {
          db.singleVisits ??= [];
          db.recurringSeries ??= [];
          const p = findPatient(db, input.patientId);
          if (!DATE_RE.test(input.date)) throw new ApiError("validation", "date");
          const timeValidation = validateVisitTimes(input.startTime, input.endTime);
          if (!timeValidation.valid) {
            throw new ApiError("validation", timeValidation.error ?? "Invalid visit times");
          }

          const repeatWeeks =
            input.repeatEveryWeeks && input.repeatEveryWeeks >= 1 && input.repeatEveryWeeks <= 4
              ? (input.repeatEveryWeeks as 1 | 2 | 3 | 4)
              : 0;

          const createdAt = toISO(at);

          if (repeatWeeks > 0) {
            const conflict = checkRecurringSeriesConflict(db, {
              startDate: input.date,
              everyWeeks: repeatWeeks as 1 | 2 | 3 | 4,
              startTime: input.startTime,
              endTime: input.endTime,
            });
            if (conflict) {
              throw new ApiError("conflict", conflict.message);
            }

            const seriesId = "s-" + (db.recurringSeries.length + 1) + "-" + Date.now().toString(36);
            const series: RecurringSeries = {
              id: seriesId,
              patientId: p.id,
              patientAlias: p.alias,
              startDate: input.date,
              startTime: input.startTime,
              endTime: input.endTime,
              everyWeeks: repeatWeeks as 1 | 2 | 3 | 4,
              overrides: {},
              createdAt,
            };
            db.recurringSeries.push(series);
            if (!p.schedule && (repeatWeeks === 1 || repeatWeeks === 2)) {
              p.schedule = {
                weekday: weekdayOf(input.date),
                time: formatTime(input.startTime),
                frequency: repeatWeeks === 2 ? "biweekly" : "weekly",
                lengthMinutes: Math.max(15, toMinutes(input.endTime) - toMinutes(input.startTime)),
              };
            }

            return {
              id: `${series.id}:${input.date}`,
              patientId: p.id,
              patientAlias: p.alias,
              date: input.date,
              startTime: input.startTime,
              endTime: input.endTime,
              createdAt,
              seriesId: series.id,
            };
          } else {
            const conflict = checkSingleVisitConflict(db, {
              date: input.date,
              startTime: input.startTime,
              endTime: input.endTime,
            });
            if (conflict) {
              throw new ApiError("conflict", conflict.message);
            }

            const visitId = "v-" + (db.singleVisits.length + 1) + "-" + Date.now().toString(36);
            const single: SingleVisit = {
              id: visitId,
              patientId: p.id,
              patientAlias: p.alias,
              date: input.date,
              startTime: input.startTime,
              endTime: input.endTime,
              createdAt,
            };
            db.singleVisits.push(single);

            return { ...single };
          }
        }, true),

      update: (visitId: string, input: UpdateVisitInput) =>
        run((db, at) => {
          db.singleVisits ??= [];
          db.recurringSeries ??= [];
          const p = findPatient(db, input.patientId);
          if (input.date && !DATE_RE.test(input.date)) throw new ApiError("validation", "date");
          const timeValidation = validateVisitTimes(input.startTime, input.endTime);
          if (!timeValidation.valid) {
            throw new ApiError("validation", timeValidation.error ?? "Invalid visit times");
          }

          let targetDate: string;
          if (visitId.includes(":")) {
            const [, occurrenceDate] = visitId.split(":");
            targetDate = input.date ?? occurrenceDate;
          } else {
            const v = db.singleVisits.find((x) => x.id === visitId);
            if (!v) throw new ApiError("not_found", "visit " + visitId);
            targetDate = input.date ?? v.date;
          }

          const conflict = checkSingleVisitConflict(db, {
            date: targetDate,
            startTime: input.startTime,
            endTime: input.endTime,
            ignoredVisitId: visitId,
          });
          if (conflict) {
            throw new ApiError("conflict", conflict.message);
          }

          if (visitId.includes(":")) {
            const [seriesId, occurrenceDate] = visitId.split(":");
            const series = db.recurringSeries.find((x) => x.id === seriesId);
            if (!series) throw new ApiError("not_found", "visit series " + seriesId);

            series.overrides ??= {};

            if (input.date && input.date !== occurrenceDate) {
              series.overrides[occurrenceDate] = {
                originalDate: occurrenceDate,
                cancelled: true,
              };

              const singleId = "v-" + (db.singleVisits.length + 1) + "-" + Date.now().toString(36);
              const detachedVisit: SingleVisit = {
                id: singleId,
                patientId: p.id,
                patientAlias: p.alias,
                date: input.date,
                startTime: input.startTime,
                endTime: input.endTime,
                createdAt: toISO(at),
              };
              db.singleVisits.push(detachedVisit);

              return { ...detachedVisit };
            } else {
              series.overrides[occurrenceDate] = {
                originalDate: occurrenceDate,
                patientId: p.id,
                startTime: input.startTime,
                endTime: input.endTime,
              };

              return {
                id: visitId,
                patientId: p.id,
                patientAlias: p.alias,
                date: occurrenceDate,
                startTime: input.startTime,
                endTime: input.endTime,
                createdAt: series.createdAt,
                seriesId: series.id,
              };
            }
          } else {
            const v = db.singleVisits.find((x) => x.id === visitId);
            if (!v) throw new ApiError("not_found", "visit " + visitId);

            v.patientId = p.id;
            v.patientAlias = p.alias;
            v.startTime = input.startTime;
            v.endTime = input.endTime;
            if (input.date) v.date = input.date;
            return { ...v };
          }
        }, true),

      delete: (visitId: string) =>
        run((db) => {
          db.singleVisits ??= [];
          db.recurringSeries ??= [];

          if (visitId.includes(":")) {
            const [seriesId, occurrenceDate] = visitId.split(":");
            const series = db.recurringSeries.find((x) => x.id === seriesId);
            if (!series) throw new ApiError("not_found", "visit series " + seriesId);

            series.overrides ??= {};
            series.overrides[occurrenceDate] = {
              originalDate: occurrenceDate,
              cancelled: true,
            };
            db.overrides[series.patientId] = [
              ...(db.overrides[series.patientId] ?? []).filter((o) => o.originalDate !== occurrenceDate),
              { originalDate: occurrenceDate, cancelled: true },
            ];
          } else {
            const idx = db.singleVisits.findIndex((v) => v.id === visitId);
            if (idx === -1) throw new ApiError("not_found", "visit " + visitId);
            db.singleVisits.splice(idx, 1);
          }
        }, true),

      deleteSeries: (seriesId: string) =>
        run((db) => {
          db.recurringSeries ??= [];
          const removed = db.recurringSeries.find((s) => s.id === seriesId);
          db.recurringSeries = db.recurringSeries.filter((s) => s.id !== seriesId);
          if (removed) {
            const stillHasSeries = db.recurringSeries.some((s) => s.patientId === removed.patientId);
            if (!stillHasSeries) {
              const p = db.patients.find((x) => x.id === removed.patientId);
              if (p) p.schedule = null;
            }
          }
        }, true),
    },
  };
}
