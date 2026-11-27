import { CUSTOM_SECTION_ICON, MAX_NOTE_SECTIONS } from "../../catalog/noteSections";
import { daysBetween, localDate, localTime, toISO, weekdayOf } from "../../time";
import { formatTime, fromMinutes, parseTime, toMinutes } from "../../timeOfDay";
import { ApiError } from "../errors";
import type {
  CalendarVisit,
  EmotionValence,
  HomeworkTask,
  HomeworkTaskInput,
  ISODate,
  ISODateTime,
  NoteSectionConfig,
  PairingCode,
  PartOfDay,
  Patient,
  PatientConfig,
  PatientConfigInput,
  PatientEmotion,
  PatientStatus,
  PatientSummary,
  ScheduleRule,
  Session,
  TaskProgressRow,
  Therapist,
  WeekSummary,
  WeekdayShort,
} from "../types";

// ---------------------------------------------------------------------------
// Backend DTO contracts (authoritative: thelpy_backend Java DTOs)
// ---------------------------------------------------------------------------

export interface BackendTherapistProfileDto {
  id: string;
  email: string;
  name: string | null;
  surname: string | null;
  title: string | null;
  displayName: string | null;
}

export interface BackendLoginResultDto {
  ok: boolean;
  therapist: BackendTherapistProfileDto | null;
  token: string | null;
  error: string | null;
}

export type BackendPatientStatus = "PENDING" | "ACTIVE" | "ENDED";

export interface BackendPatientSummaryDto {
  id: string;
  alias: string;
  status: BackendPatientStatus;
  therapyStartDate: string | null;
  appLinkedAt: string | null;
  endedAt: string | null;
  createdAt: string;
}

export interface BackendPatientResponseDto extends BackendPatientSummaryDto {
  therapistId: string;
  updatedAt: string | null;
}

export interface BackendPatientDraftDto {
  patientId: string;
  alias: string;
  pairingCode: string | null;
  pairingCodeExpiresAt: string | null;
}

export interface BackendGeneralConfigDto {
  patientId: string;
  version: number | null;
  alias: string | null;
  therapyStatus: BackendPatientStatus | null;
  therapistDisplayName: string | null;
  widgetMoments: boolean | null;
  widgetWellbeingRating: boolean | null;
  widgetTasks: boolean | null;
  widgetNotes: boolean | null;
  learningPeriodDays: number | null;
  dailyPromptLimit: number | null;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
}

export interface BackendUpdateGeneralConfigDto {
  widgetMoments: boolean;
  widgetWellbeingRating: boolean;
  widgetTasks: boolean;
  widgetNotes: boolean;
}

export interface BackendNoteSectionDto {
  key: string;
  title: string;
  kind: string | null;
  icon: string | null;
  sortOrder: number | null;
  custom: boolean | null;
}

export interface BackendPatientEmotionDto {
  id?: string;
  key: string;
  label: string;
  name?: string;
  valence: "POSITIVE" | "NEGATIVE";
  sortOrder?: number | null;
}

export type BackendTaskKind = "ONCE" | "RECURRING";

export interface BackendTaskDefinitionDto {
  id: string;
  patientId: string;
  title: string;
  description: string | null;
  icon: string | null;
  kind: BackendTaskKind;
  daysOfWeek: string[] | null;
  dueDate: string | null;
  reminderTime: string | null;
  active: boolean | null;
  agreedOn: string | null;
}

export interface BackendCreateTaskDto {
  title: string;
  description: string;
  icon: string;
  kind: BackendTaskKind;
  daysOfWeek: string[];
  dueDate: string | null;
  reminderTime: string;
  agreedOn: string;
}

export interface BackendUpdateTaskDto {
  title: string;
  description: string;
  kind: BackendTaskKind;
  daysOfWeek: string[];
  dueDate: string | null;
  reminderTime: string;
}

export type BackendSessionStatus = "SCHEDULED" | "CANCELLED" | "COMPLETED";

export interface BackendCalendarVisitDto {
  id: string;
  patientId: string;
  patientAlias: string | null;
  therapistId: string;
  seriesId: string | null;
  startsAt: string;
  durationMinutes: number | null;
  status: BackendSessionStatus;
}

export interface BackendDayBarDto {
  dayOfWeek: string;
  date: string;
  watchCount: number;
  manualCount: number;
  totalCount: number;
}

export type BackendPartOfDay = "NIGHT" | "MORNING" | "MIDDAY" | "AFTERNOON" | "EVENING";

export interface BackendTimeHeatmapDto {
  partOfDay: BackendPartOfDay;
  count: number;
  percentage: number;
}

export interface BackendStressAnalyticsDto {
  patientId: string;
  from: string;
  to: string;
  totalMoments: number;
  previousPeriodMoments: number;
  momentsChangePercent: number | null;
  watchCount: number;
  manualCount: number;
  dayBars: BackendDayBarDto[];
  timeHeatmap: BackendTimeHeatmapDto[];
}

export interface BackendTaskProgressItemDto {
  taskId: string;
  title: string;
  kind: BackendTaskKind;
  icon: string | null;
  requiredCount: number;
  completedCount: number;
  progressPercent: number;
  daysOfWeek: string[];
  completionDates: string[];
}

export interface BackendWeeklyTaskProgressDto {
  patientId: string;
  from: string;
  to: string;
  totalTasks: number;
  completedTasks: number;
  overallProgressPercent: number;
  items: BackendTaskProgressItemDto[];
}

// ---------------------------------------------------------------------------
// Constants & small helpers
// ---------------------------------------------------------------------------

const DAY_MS = 86_400_000;
const STATUS_RANK: Record<PatientStatus, number> = { active: 0, pending: 1, ended: 2 };

export const WEEKDAY_SHORTS: WeekdayShort[] = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];
export const DEFAULT_SCHEDULE_RULE: ScheduleRule = {
  weekday: 1,
  time: "10:00",
  frequency: "weekly",
  lengthMinutes: 50,
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

const SHORT_TO_BACKEND_DAY: Record<WeekdayShort, string> = {
  pn: "MON",
  wt: "TUE",
  śr: "WED",
  cz: "THU",
  pt: "FRI",
  sb: "SAT",
  nd: "SUN",
};

const BACKEND_TO_SHORT_DAY: Record<string, WeekdayShort> = {
  MON: "pn",
  MONDAY: "pn",
  TUE: "wt",
  TUESDAY: "wt",
  WED: "śr",
  WEDNESDAY: "śr",
  THU: "cz",
  THURSDAY: "cz",
  FRI: "pt",
  FRIDAY: "pt",
  SAT: "sb",
  SATURDAY: "sb",
  SUN: "nd",
  SUNDAY: "nd",
};

function toWarsawIsoOrFallback(instant: string | null | undefined): ISODateTime | null {
  if (!instant) return null;
  const d = new Date(instant);
  if (Number.isNaN(d.getTime())) return instant;
  return toISO(d);
}

function normalizeTimeHHmm(raw: string | null | undefined, fallback = "21:00"): string {
  if (!raw) return fallback;
  const parsed = parseTime(raw);
  return parsed ? formatTime(parsed) : fallback;
}

// ---------------------------------------------------------------------------
// Auth & Pairing
// ---------------------------------------------------------------------------

export function mapTherapistProfile(
  dto: BackendTherapistProfileDto,
  fallbackOverride?: Partial<Therapist> | null,
): Therapist {
  const firstName = fallbackOverride?.firstName ?? dto.name ?? "";
  const lastName = fallbackOverride?.lastName ?? dto.surname ?? "";
  const title = fallbackOverride?.title ?? dto.title ?? "";
  const center = fallbackOverride?.center ?? "";

  const displayTitle = title && title.trim().toLowerCase() !== "brak" ? title : "";
  const displayFirst = firstName && firstName.trim().toLowerCase() !== "brak" ? firstName : "";
  const displayLast = lastName && lastName.trim().toLowerCase() !== "brak" ? lastName : "";

  const nameParts = [displayTitle, displayFirst, displayLast]
    .filter((x) => Boolean(x && x.trim()))
    .join(" ")
    .trim();
  const fullName = nameParts || dto.displayName?.trim() || dto.email;

  return {
    id: dto.id,
    name: fullName,
    center,
    email: dto.email,
    firstName,
    lastName,
    title,
  };
}

export function mapPairingDtoToCode(dto: BackendPatientDraftDto): PairingCode | null {
  if (!dto.pairingCode || !dto.pairingCodeExpiresAt) return null;
  const expiresMs = new Date(dto.pairingCodeExpiresAt).getTime();
  if (Number.isNaN(expiresMs)) return null;

  return {
    code: dto.pairingCode,
    createdAt: toISO(new Date(expiresMs - DAY_MS)),
    expiresAt: toISO(new Date(expiresMs)),
    usedAt: null,
  };
}

// ---------------------------------------------------------------------------
// Visits & Sessions
// ---------------------------------------------------------------------------

export function mapVisitDtoToSession(dto: BackendCalendarVisitDto): Session {
  const d = new Date(dto.startsAt);
  return {
    id: dto.id,
    patientId: dto.patientId,
    startsAt: Number.isNaN(d.getTime()) ? dto.startsAt : toISO(d),
    lengthMinutes: dto.durationMinutes ?? 50,
    status: dto.status === "CANCELLED" ? "cancelled" : "scheduled",
    movedFrom: null,
  };
}

export function mapVisitDtoToCalendarVisit(dto: BackendCalendarVisitDto): CalendarVisit {
  const startStr = localTime(dto.startsAt);
  const startTime = parseTime(startStr) ?? { hour: 10, minute: 0 };
  const duration = dto.durationMinutes ?? 50;
  const endTime = fromMinutes(toMinutes(startTime) + duration);
  const d = new Date(dto.startsAt);

  return {
    id: dto.id,
    patientId: dto.patientId,
    patientAlias: dto.patientAlias ?? "",
    date: localDate(dto.startsAt),
    startTime,
    endTime,
    createdAt: Number.isNaN(d.getTime()) ? dto.startsAt : toISO(d),
    ...(dto.seriesId ? { seriesId: dto.seriesId } : {}),
  };
}

// ---------------------------------------------------------------------------
// Patients & Schedule derivation
// ---------------------------------------------------------------------------

export function mapPatientStatus(status: BackendPatientStatus): PatientStatus {
  return status.toLowerCase() as PatientStatus;
}

export function validateNewPatientInput(input: {
  alias: string;
  therapyStartDate: string;
  schedule?: ScheduleRule | null;
}): ScheduleRule | null {
  if (!input.alias.trim()) {
    throw new ApiError("validation", "alias");
  }
  if (!DATE_RE.test(input.therapyStartDate)) {
    throw new ApiError("validation", "therapyStartDate");
  }
  if (!input.schedule) {
    return null;
  }
  const { schedule } = input;
  if (![1, 2, 3, 4, 5, 6, 7].includes(schedule.weekday)) {
    throw new ApiError("validation", "weekday");
  }
  const parsedTime = parseTime(schedule.time);
  if (!parsedTime) {
    throw new ApiError("validation", "time");
  }
  if (schedule.frequency !== "weekly" && schedule.frequency !== "biweekly") {
    throw new ApiError("validation", "frequency");
  }
  if (!(schedule.lengthMinutes > 0)) {
    throw new ApiError("validation", "lengthMinutes");
  }
  return {
    weekday: schedule.weekday,
    time: formatTime(parsedTime),
    frequency: schedule.frequency,
    lengthMinutes: schedule.lengthMinutes,
  };
}

export function deriveScheduleRule(
  patientVisits: BackendCalendarVisitDto[],
  at: Date,
  fallbackSchedule?: ScheduleRule | null,
): ScheduleRule | null {
  const today = localDate(at);
  const activeSeriesVisits = patientVisits
    .filter((v) => v.status !== "CANCELLED" && v.seriesId !== null)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  if (activeSeriesVisits.length === 0) {
    return fallbackSchedule ? { ...fallbackSchedule } : null;
  }

  const anchor = activeSeriesVisits.find((v) => localDate(v.startsAt) >= today) ?? activeSeriesVisits[0];
  const sameSeries = activeSeriesVisits.filter((v) => v.seriesId === anchor.seriesId);
  const anchorDate = localDate(anchor.startsAt);
  const parsedTime = parseTime(localTime(anchor.startsAt));

  let frequency: ScheduleRule["frequency"] = fallbackSchedule?.frequency ?? "weekly";
  if (sameSeries.length >= 2) {
    const gap = daysBetween(localDate(sameSeries[0].startsAt), localDate(sameSeries[1].startsAt));
    frequency = gap >= 13 && gap % 14 === 0 ? "biweekly" : "weekly";
  }

  return {
    weekday: weekdayOf(anchorDate),
    time: parsedTime ? formatTime(parsedTime) : "10:00",
    frequency,
    lengthMinutes: anchor.durationMinutes ?? 50,
  };
}

export function mapPatientFromDto(
  dto: BackendPatientSummaryDto | BackendPatientResponseDto,
  schedule: ScheduleRule | null,
  at: Date,
): Patient {
  const createdAt = toWarsawIsoOrFallback(dto.createdAt) ?? toISO(at);
  return {
    id: dto.id,
    alias: dto.alias,
    status: mapPatientStatus(dto.status),
    createdAt,
    therapyStartDate: dto.therapyStartDate ?? localDate(createdAt),
    schedule,
    appLinkedAt: toWarsawIsoOrFallback(dto.appLinkedAt),
    endedAt: toWarsawIsoOrFallback(dto.endedAt),
  };
}

export function summarizeBackendPatient(
  patient: Patient,
  patientVisits: BackendCalendarVisitDto[],
  at: Date,
): PatientSummary {
  const today = localDate(at);
  const upcoming = patientVisits
    .filter((v) => v.status !== "CANCELLED" && localDate(v.startsAt) >= today)
    .map(mapVisitDtoToSession)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const nextSession = patient.status === "ended" ? null : (upcoming[0] ?? null);
  const sessionToday = nextSession && localDate(nextSession.startsAt) === today ? nextSession : null;

  return {
    patient,
    nextSession,
    sessionToday,
    sessionUnlocked: patient.status === "active" && sessionToday !== null,
  };
}

export function orderPatientSummaries(items: PatientSummary[]): PatientSummary[] {
  const timestamp = (s: string | null | undefined, fallback: number) => {
    if (!s) return fallback;
    const ms = new Date(s).getTime();
    return Number.isNaN(ms) ? fallback : ms;
  };

  return [...items].sort((a, b) => {
    const rankDiff = STATUS_RANK[a.patient.status] - STATUS_RANK[b.patient.status];
    if (rankDiff !== 0) return rankDiff;
    switch (a.patient.status) {
      case "active":
        return timestamp(a.nextSession?.startsAt, Infinity) - timestamp(b.nextSession?.startsAt, Infinity);
      case "pending":
        return timestamp(b.patient.createdAt, 0) - timestamp(a.patient.createdAt, 0);
      default:
        return timestamp(b.patient.endedAt, 0) - timestamp(a.patient.endedAt, 0);
    }
  });
}

// ---------------------------------------------------------------------------
// Config & Note Sections
// ---------------------------------------------------------------------------

function defaultSectionIcon(key: string, custom: boolean): string {
  if (custom) return CUSTOM_SECTION_ICON;
  if (key === "week" || key === "default-week") return "event_note";
  if (key === "feelings" || key === "default-feel") return "favorite";
  if (key === "talk" || key === "default-talk") return "forum";
  return "notes";
}

export function mapPatientConfig(
  general: BackendGeneralConfigDto,
  sections: BackendNoteSectionDto[],
): PatientConfig {
  const sorted = [...sections].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const version = general.version ?? 1;

  return {
    patientId: general.patientId,
    widgets: {
      stress: Boolean(general.widgetMoments),
      mood: Boolean(general.widgetWellbeingRating),
      homework: Boolean(general.widgetTasks),
      notes: Boolean(general.widgetNotes),
    },
    noteSections: sorted.map((s): NoteSectionConfig => {
      const isCustom = Boolean(s.custom) || s.kind?.toLowerCase() === "custom";
      return {
        id: s.key,
        title: s.title,
        kind: isCustom ? "custom" : "default",
        icon: s.icon?.trim() || defaultSectionIcon(s.key, isCustom),
      };
    }),
    updatedAt: new Date(version * 1000).toISOString(),
  };
}

export function validateNoteSectionsInput(noteSections: PatientConfigInput["noteSections"]): void {
  if (noteSections.length > MAX_NOTE_SECTIONS) {
    throw new ApiError("validation", "too many sections");
  }
  for (const s of noteSections) {
    if (!s.title.trim()) {
      throw new ApiError("validation", "empty section title");
    }
  }
}

export function validatePatientConfigInput(input: PatientConfigInput): void {
  validateNoteSectionsInput(input.noteSections);
}

export function toUpdateWidgetsDto(widgets: PatientConfigInput["widgets"]): BackendUpdateGeneralConfigDto {
  return {
    widgetMoments: Boolean(widgets.stress),
    widgetWellbeingRating: Boolean(widgets.mood),
    widgetTasks: Boolean(widgets.homework),
    widgetNotes: Boolean(widgets.notes),
  };
}

export function toUpdateGeneralConfigDto(input: PatientConfigInput): BackendUpdateGeneralConfigDto {
  return toUpdateWidgetsDto(input.widgets);
}

export function toNoteSectionDtosFromList(noteSections: PatientConfigInput["noteSections"]): BackendNoteSectionDto[] {
  return noteSections.map((s, index) => ({
    key: s.id.trim() || `custom-${index}`,
    title: s.title.trim(),
    kind: s.kind,
    icon: s.kind === "custom" ? s.icon || CUSTOM_SECTION_ICON : s.icon,
    sortOrder: index,
    custom: s.kind === "custom",
  }));
}

export function toNoteSectionDtos(input: PatientConfigInput): BackendNoteSectionDto[] {
  return toNoteSectionDtosFromList(input.noteSections);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function slugifyEmotion(text: string): string {
  const polishMap: Record<string, string> = {
    ą: "a",
    ć: "c",
    ę: "e",
    ł: "l",
    ń: "n",
    ó: "o",
    ś: "s",
    ź: "z",
    ż: "z",
  };
  return text
    .toLowerCase()
    .split("")
    .map((ch) => polishMap[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function mapEmotionDto(dto: BackendPatientEmotionDto): PatientEmotion {
  return {
    id: dto.id ?? dto.key,
    key: dto.key,
    name: dto.label ?? dto.name ?? "",
    valence: dto.valence.toLowerCase() as EmotionValence,
    sortOrder: dto.sortOrder ?? undefined,
  };
}

export function toEmotionDto(e: PatientEmotion, index: number): BackendPatientEmotionDto {
  const label = e.name.trim();
  const rawKey = e.key?.trim();
  const key = rawKey || slugifyEmotion(label) || `emotion-${index}`;
  return {
    ...(e.id && UUID_RE.test(e.id) ? { id: e.id } : {}),
    key,
    label,
    valence: e.valence.toUpperCase() as "POSITIVE" | "NEGATIVE",
    sortOrder: index,
  };
}

// ---------------------------------------------------------------------------
// Homework Tasks
// ---------------------------------------------------------------------------

export function mapTaskDefinitionDto(dto: BackendTaskDefinitionDto, at: Date): HomeworkTask {
  const isOnce = dto.kind === "ONCE";
  const mappedDays = (dto.daysOfWeek ?? [])
    .map((d) => BACKEND_TO_SHORT_DAY[d.trim().toUpperCase()])
    .filter((d): d is WeekdayShort => Boolean(d));

  return {
    id: dto.id,
    patientId: dto.patientId,
    title: dto.title,
    description: dto.description ?? "",
    icon: dto.icon?.trim() || "task_alt",
    kind: isOnce ? "once" : "recurring",
    days: isOnce ? [] : WEEKDAY_SHORTS.filter((d) => mappedDays.includes(d)),
    due: isOnce ? (dto.dueDate ?? null) : null,
    reminder: normalizeTimeHHmm(dto.reminderTime, "21:00"),
    status: dto.active === false ? "done" : "active",
    agreedOn: dto.agreedOn ?? localDate(at),
    doneMeta: null,
    updatedAt: toISO(at),
  };
}

export function orderHomeworkTasks(tasks: HomeworkTask[]): HomeworkTask[] {
  const indexed = tasks.map((task, i) => ({ task, i }));
  indexed.sort((a, b) => {
    if (a.task.status !== b.task.status) return a.task.status === "active" ? -1 : 1;
    if (a.task.status === "active" && a.task.agreedOn !== b.task.agreedOn) {
      return a.task.agreedOn < b.task.agreedOn ? -1 : 1;
    }
    return a.i - b.i;
  });
  return indexed.map((x) => x.task);
}

export function normalizeHomeworkInput(input: HomeworkTaskInput): HomeworkTaskInput {
  const title = input.title.trim();
  if (!title) throw new ApiError("validation", "title");
  if (!TIME_RE.test(input.reminder)) throw new ApiError("validation", "reminder");

  if (input.kind === "recurring") {
    const days = WEEKDAY_SHORTS.filter((d) => input.days.includes(d));
    if (days.length === 0) throw new ApiError("validation", "days");
    return {
      title,
      description: input.description,
      kind: "recurring",
      days,
      due: null,
      reminder: input.reminder,
    };
  }

  if (!input.due || !DATE_RE.test(input.due)) {
    throw new ApiError("validation", "due");
  }
  return {
    title,
    description: input.description,
    kind: "once",
    days: [],
    due: input.due,
    reminder: input.reminder,
  };
}

export function toCreateTaskDto(input: HomeworkTaskInput, agreedOn: ISODate): BackendCreateTaskDto {
  const normalized = normalizeHomeworkInput(input);
  return {
    title: normalized.title,
    description: normalized.description,
    icon: "task_alt",
    kind: normalized.kind === "once" ? "ONCE" : "RECURRING",
    daysOfWeek: normalized.days.map((d) => SHORT_TO_BACKEND_DAY[d]),
    dueDate: normalized.kind === "once" ? normalized.due : null,
    reminderTime: normalized.reminder,
    agreedOn,
  };
}

export function toUpdateTaskDto(input: HomeworkTaskInput): BackendUpdateTaskDto {
  const normalized = normalizeHomeworkInput(input);
  return {
    title: normalized.title,
    description: normalized.description,
    kind: normalized.kind === "once" ? "ONCE" : "RECURRING",
    daysOfWeek: normalized.kind === "recurring" ? normalized.days.map((d) => SHORT_TO_BACKEND_DAY[d]) : [],
    dueDate: normalized.kind === "once" ? normalized.due : null,
    reminderTime: normalized.reminder,
  };
}

export function mapTaskProgressDto(dto: BackendWeeklyTaskProgressDto): TaskProgressRow[] {
  return (dto.items ?? []).map((item) => {
    const done = item.requiredCount > 0 ? Math.min(item.completedCount, item.requiredCount) : item.completedCount;
    return {
      taskId: item.taskId,
      title: item.title,
      percent: Math.round(item.progressPercent),
      label: `${done} z ${item.requiredCount}`,
    };
  });
}

// ---------------------------------------------------------------------------
// Stress & WeekSummary
// ---------------------------------------------------------------------------

function mapPartOfDay(part: BackendPartOfDay): PartOfDay {
  switch (part) {
    case "MORNING":
      return "morning";
    case "MIDDAY":
      return "noon";
    case "AFTERNOON":
      return "afternoon";
    case "NIGHT":
    case "EVENING":
    default:
      return "evening";
  }
}

export function buildWeekSummary(
  totalAnalytics: BackendStressAnalyticsDto,
  perDayAnalytics: Array<{ date: ISODate; analytics: BackendStressAnalyticsDto }>,
  progressDto?: BackendWeeklyTaskProgressDto | null,
  orderedTaskIds?: string[],
): WeekSummary {
  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  for (const bar of totalAnalytics.dayBars ?? []) {
    if (!DATE_RE.test(bar.date)) continue;
    const idx = weekdayOf(bar.date) - 1;
    byWeekday[idx] += bar.totalCount;
  }

  const byPartOfDay: Record<PartOfDay, number[]> = {
    morning: [0, 0, 0, 0, 0, 0, 0],
    noon: [0, 0, 0, 0, 0, 0, 0],
    afternoon: [0, 0, 0, 0, 0, 0, 0],
    evening: [0, 0, 0, 0, 0, 0, 0],
  };

  for (const { date, analytics } of perDayAnalytics) {
    const idx = weekdayOf(date) - 1;
    for (const item of analytics.timeHeatmap ?? []) {
      const pod = mapPartOfDay(item.partOfDay);
      byPartOfDay[pod][idx] += item.count;
    }
  }

  const partTotals = (Object.keys(byPartOfDay) as PartOfDay[]).map(
    (pod) => [pod, byPartOfDay[pod].reduce((acc, n) => acc + n, 0)] as const,
  );
  const maxPartTotal = Math.max(...partTotals.map(([, n]) => n));
  const winners = partTotals.filter(([, n]) => n === maxPartTotal);
  const topPartOfDay = maxPartTotal > 0 && winners.length === 1 ? winners[0][0] : null;

  const items = [...(progressDto?.items ?? [])];
  if (orderedTaskIds && orderedTaskIds.length > 0) {
    const rank = new Map(orderedTaskIds.map((id, i) => [id, i]));
    items.sort((a, b) => (rank.get(a.taskId) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.taskId) ?? Number.MAX_SAFE_INTEGER));
  }

  const tasks = items.map((item) => {
    const planned = item.requiredCount;
    const done = planned > 0 ? Math.min(item.completedCount, planned) : item.completedCount;
    return { taskId: item.taskId, title: item.title, done, planned };
  });

  return {
    moments: {
      total: totalAnalytics.totalMoments,
      previousTotal: totalAnalytics.previousPeriodMoments,
      watch: totalAnalytics.watchCount,
      manual: totalAnalytics.manualCount,
      byWeekday,
      byPartOfDay,
      topPartOfDay,
      topPartOfDayCount: topPartOfDay ? maxPartTotal : 0,
    },
    tasks,
    tasksDone: tasks.reduce((acc, t) => acc + t.done, 0),
    tasksPlanned: tasks.reduce((acc, t) => acc + t.planned, 0),
  };
}
