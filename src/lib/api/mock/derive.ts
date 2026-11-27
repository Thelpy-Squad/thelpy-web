// Pure mock rules (plan section 4.3). Every function takes `now` explicitly.
import { addDays, localDate, localHour, toISO, weekdayOf, zoned } from "../../time";
import type {
  HomeworkTask,
  ISODate,
  PartOfDay,
  Patient,
  PatientSummary,
  Session,
  SessionView,
  SharedNote,
  StressView,
  TaskProgressRow,
  WeekSummary,
  WeekdayShort,
} from "../types";
import type { MockDb } from "./store";

export const WEEKDAY_SHORTS: WeekdayShort[] = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

export function weekdayShortOf(d: ISODate): WeekdayShort {
  return WEEKDAY_SHORTS[weekdayOf(d) - 1];
}

/** Horizon for generated occurrences: 12 weeks after today. */
const HORIZON_DAYS = 84;

/** All occurrences of a patient's schedule, overrides applied, sorted by start. */
export function generateSessions(db: MockDb, patient: Patient, now: Date): Session[] {
  const { schedule } = patient;
  if (!schedule) return [];
  const today = localDate(now);
  let date = patient.therapyStartDate;
  while (weekdayOf(date) !== schedule.weekday) date = addDays(date, 1);
  const step = schedule.frequency === "biweekly" ? 14 : 7;
  const last = addDays(today, HORIZON_DAYS);
  const overrides = db.overrides[patient.id] ?? [];
  const endedAt = patient.endedAt ? new Date(patient.endedAt).getTime() : null;

  const out: Session[] = [];
  for (; date <= last; date = addDays(date, step)) {
    const original = toISO(zoned(date, schedule.time));
    const o = overrides.find((x) => x.originalDate === date);
    const startsAt = o?.startsAt ?? original;
    if (endedAt !== null && new Date(startsAt).getTime() > endedAt) continue;
    out.push({
      id: `${patient.id}:${date}`,
      patientId: patient.id,
      startsAt,
      lengthMinutes: schedule.lengthMinutes,
      status: o?.cancelled ? "cancelled" : "scheduled",
      movedFrom: o?.startsAt ? original : null,
    });
  }
  out.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  return out;
}

/** Non-cancelled sessions whose local date >= today, ascending. */
export function upcomingSessions(db: MockDb, patient: Patient, now: Date): Session[] {
  const today = localDate(now);
  return generateSessions(db, patient, now).filter(
    (s) => s.status !== "cancelled" && localDate(s.startsAt) >= today,
  );
}

export function summarize(db: MockDb, patient: Patient, now: Date): PatientSummary {
  const today = localDate(now);
  const nextSession = patient.status === "ended" ? null : (upcomingSessions(db, patient, now)[0] ?? null);
  const sessionToday = nextSession && localDate(nextSession.startsAt) === today ? nextSession : null;
  return {
    patient,
    nextSession,
    sessionToday,
    sessionUnlocked: patient.status === "active" && sessionToday !== null,
  };
}

const STATUS_RANK = { active: 0, pending: 1, ended: 2 } as const;

/** Active by nextSession asc, then pending by createdAt desc, then ended by endedAt desc. */
export function orderSummaries(items: PatientSummary[]): PatientSummary[] {
  const t = (s: string | null | undefined, fallback: number) => (s ? new Date(s).getTime() : fallback);
  return [...items].sort((a, b) => {
    const r = STATUS_RANK[a.patient.status] - STATUS_RANK[b.patient.status];
    if (r !== 0) return r;
    switch (a.patient.status) {
      case "active":
        return t(a.nextSession?.startsAt, Infinity) - t(b.nextSession?.startsAt, Infinity);
      case "pending":
        return t(b.patient.createdAt, 0) - t(a.patient.createdAt, 0);
      default:
        return t(b.patient.endedAt, 0) - t(a.patient.endedAt, 0);
    }
  });
}

/** Active first (agreedOn asc, then stored order), then done (stored order). */
export function orderTasks(tasks: HomeworkTask[]): HomeworkTask[] {
  const indexed = tasks.map((task, i) => ({ task, i }));
  indexed.sort((a, b) => {
    if (a.task.status !== b.task.status) return a.task.status === "active" ? -1 : 1;
    if (a.task.status === "active" && a.task.agreedOn !== b.task.agreedOn)
      return a.task.agreedOn < b.task.agreedOn ? -1 : 1;
    return a.i - b.i;
  });
  return indexed.map((x) => x.task);
}

/** Local date of the latest non-cancelled session on or before today, or null. */
export function latestSessionDate(db: MockDb, patient: Patient, now: Date): ISODate | null {
  const today = localDate(now);
  const past = generateSessions(db, patient, now).filter(
    (s) => s.status !== "cancelled" && localDate(s.startsAt) <= today,
  );
  return past.length ? localDate(past[past.length - 1].startsAt) : null;
}

/** First Monday strictly after today. */
export function firstMondayAfter(now: Date): ISODate {
  let d = addDays(localDate(now), 1);
  while (weekdayOf(d) !== 1) d = addDays(d, 1);
  return d;
}

export function partOfDay(hour: number): PartOfDay {
  if (hour >= 6 && hour < 11) return "morning";
  if (hour >= 11 && hour < 14) return "noon";
  if (hour >= 14 && hour < 18) return "afternoon";
  return "evening";
}

/** Week window for session S: previous non-cancelled session's date (or S-7) .. day before S. */
export function weekWindow(sessions: Session[], session: Session): { from: ISODate; to: ISODate } {
  const sDate = localDate(session.startsAt);
  const prev = sessions
    .filter((s) => s.status !== "cancelled" && localDate(s.startsAt) < sDate)
    .pop();
  return { from: prev ? localDate(prev.startsAt) : addDays(sDate, -7), to: addDays(sDate, -1) };
}

function inRange(d: ISODate, from: ISODate, to: ISODate): boolean {
  return d >= from && d <= to;
}

export function weekSummary(
  db: MockDb,
  patient: Patient,
  window: { from: ISODate; to: ISODate },
): WeekSummary {
  const { from, to } = window;
  const prevFrom = addDays(from, -7);
  const prevTo = addDays(from, -1);
  const mine = db.moments.filter((m) => m.patientId === patient.id);
  const current = mine.filter((m) => inRange(localDate(m.occurredAt), from, to));
  const previous = mine.filter((m) => inRange(localDate(m.occurredAt), prevFrom, prevTo));

  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  const byPartOfDay: Record<PartOfDay, number[]> = {
    morning: [0, 0, 0, 0, 0, 0, 0],
    noon: [0, 0, 0, 0, 0, 0, 0],
    afternoon: [0, 0, 0, 0, 0, 0, 0],
    evening: [0, 0, 0, 0, 0, 0, 0],
  };
  for (const m of current) {
    const i = weekdayOf(localDate(m.occurredAt)) - 1;
    byWeekday[i] += 1;
    byPartOfDay[partOfDay(localHour(m.occurredAt))][i] += 1;
  }
  const totals = (Object.keys(byPartOfDay) as PartOfDay[]).map(
    (p) => [p, byPartOfDay[p].reduce((a, b) => a + b, 0)] as const,
  );
  const max = Math.max(...totals.map(([, n]) => n));
  const winners = totals.filter(([, n]) => n === max);
  const topPartOfDay = max > 0 && winners.length === 1 ? winners[0][0] : null;

  const active = orderTasks(db.tasks.filter((t) => t.patientId === patient.id)).filter(
    (t) => t.status === "active",
  );
  const tasks = active.map((task) => {
    let planned = 0;
    if (task.kind === "recurring") {
      for (let d = from; d <= to; d = addDays(d, 1)) {
        if (d >= task.agreedOn && task.days.includes(weekdayShortOf(d))) planned += 1;
      }
    } else if (task.agreedOn <= to && task.due !== null && task.due >= from) {
      planned = 1;
    }
    const doneRaw = db.completions.filter(
      (c) => c.taskId === task.id && inRange(localDate(c.at), from, to),
    ).length;
    return { taskId: task.id, title: task.title, done: Math.min(doneRaw, planned), planned };
  });

  return {
    moments: {
      total: current.length,
      previousTotal: previous.length,
      watch: current.filter((m) => m.source === "watch").length,
      manual: current.filter((m) => m.source === "manual").length,
      byWeekday,
      byPartOfDay,
      topPartOfDay,
      topPartOfDayCount: topPartOfDay ? max : 0,
    },
    tasks,
    tasksDone: tasks.reduce((a, t) => a + t.done, 0),
    tasksPlanned: tasks.reduce((a, t) => a + t.planned, 0),
  };
}

/** Shared note for a session, visible iff sharedAt <= now < visibleUntil. */
export function visibleSharedNote(db: MockDb, sessionId: string, now: Date): SharedNote | null {
  const t = now.getTime();
  const n = db.sharedNotes.find(
    (x) =>
      x.sessionId === sessionId &&
      new Date(x.sharedAt).getTime() <= t &&
      t < new Date(x.visibleUntil).getTime(),
  );
  if (!n) return null;
  return { sharedAt: n.sharedAt, visibleUntil: n.visibleUntil, sections: n.sections };
}

/** Unlocked 00:00–23:59 on the local date of a non-cancelled session of an active patient (R6). */
export function sessionView(db: MockDb, patient: Patient, now: Date): SessionView {
  const summary = summarize(db, patient, now);
  if (!summary.sessionUnlocked || !summary.sessionToday) {
    return { state: "locked", nextSession: summary.nextSession };
  }
  const session = summary.sessionToday;
  const window = weekWindow(generateSessions(db, patient, now), session);
  return {
    state: "unlocked",
    session,
    window,
    summary: weekSummary(db, patient, window),
    sharedNote: visibleSharedNote(db, session.id, now),
  };
}

/** Stress view for patient, available anytime (Variant B). Window is week up to next session (or rolling 7 days). */
export function stressView(db: MockDb, patient: Patient, now: Date): StressView {
  const sessions = generateSessions(db, patient, now);
  const next = upcomingSessions(db, patient, now)[0] ?? null;
  const window = next
    ? weekWindow(sessions, next)
    : { from: addDays(localDate(now), -6), to: localDate(now) };
  return {
    window,
    summary: weekSummary(db, patient, window),
  };
}

/** Task completion progress for the current week window. */
export function taskProgress(db: MockDb, patient: Patient, now: Date): TaskProgressRow[] {
  const sessions = generateSessions(db, patient, now);
  const next = upcomingSessions(db, patient, now)[0] ?? null;
  const window = next
    ? weekWindow(sessions, next)
    : { from: addDays(localDate(now), -6), to: localDate(now) };
  const ws = weekSummary(db, patient, window);
  return ws.tasks.map((t) => ({
    taskId: t.taskId,
    title: t.title,
    percent: t.planned === 0 ? 0 : Math.round((t.done / t.planned) * 100),
    label: `${t.done} z ${t.planned}`,
  }));
}
