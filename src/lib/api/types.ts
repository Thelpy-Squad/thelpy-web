// Domain types: the contract every screen codes against (plan section 4.1).

export type ISODate = string; // 'YYYY-MM-DD', Warsaw local date
export type ISODateTime = string; // ISO 8601 with offset
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7; // ISO, 1 = Monday
export type WeekdayShort = "pn" | "wt" | "śr" | "cz" | "pt" | "sb" | "nd";
export type PatientStatus = "pending" | "active" | "ended";
export type PartOfDay = "morning" | "noon" | "afternoon" | "evening"; // [6,11) [11,14) [14,18) [18,6)

export interface Therapist {
  id: string;
  name: string;
  center: string;
  email: string;
  firstName?: string;
  lastName?: string;
  title?: string;
}

export interface UpdateTherapistInput {
  firstName: string;
  lastName: string;
  title?: string;
  center?: string;
}

export interface GoogleAuthInput {
  googleId: string;
  email: string;
  name: string;
  surname: string;
}

export type LoginResult = { ok: true; therapist: Therapist } | { ok: false; error: "invalid_credentials" };

export interface ScheduleRule {
  weekday: Weekday;
  time: string; // 'HH:mm'
  frequency: "weekly" | "biweekly";
  lengthMinutes: number;
}
export interface Patient {
  id: string;
  alias: string;
  status: PatientStatus;
  createdAt: ISODateTime;
  therapyStartDate: ISODate;
  schedule: ScheduleRule | null;
  appLinkedAt: ISODateTime | null;
  endedAt: ISODateTime | null;
}
export interface Session {
  id: string;
  patientId: string;
  startsAt: ISODateTime;
  lengthMinutes: number;
  status: "scheduled" | "cancelled";
  movedFrom: ISODateTime | null;
}
export interface PatientSummary {
  patient: Patient;
  nextSession: Session | null; // first non-cancelled session whose local date >= today (today's counts all day)
  sessionToday: Session | null; // that session if its local date === today
  sessionUnlocked: boolean; // status === 'active' && sessionToday !== null
}
export interface PairingCode {
  code: string; // 6 chars, no dash
  createdAt: ISODateTime;
  expiresAt: ISODateTime; // createdAt + 24 h
  usedAt: ISODateTime | null;
}
export interface PatientDraft {
  id: string;
  alias: string;
  code: PairingCode;
  defaults: { therapyStartDate: ISODate; schedule: ScheduleRule };
}
export interface NewPatientInput {
  draftId: string;
  alias: string;
  therapyStartDate: ISODate;
  schedule?: ScheduleRule | null;
}

export type ToggleableWidgetId = "stress" | "mood" | "homework" | "notes";
export type WidgetId =
  | ToggleableWidgetId
  | "thought-table"
  | "dream-journal"
  | "anxiety-situations"
  | "crisis"
  | "privacy";
export interface NoteSectionConfig {
  id: string;
  title: string;
  kind: "default" | "custom";
  icon: string;
}
export interface PatientConfig {
  patientId: string;
  widgets: Record<ToggleableWidgetId, boolean>;
  noteSections: NoteSectionConfig[];
  updatedAt: ISODateTime;
}
export interface PatientConfigInput {
  widgets: Record<ToggleableWidgetId, boolean>;
  noteSections: NoteSectionConfig[];
}

export type EmotionValence = "positive" | "negative";

export interface PatientEmotion {
  id: string;
  key: string;
  name: string;
  valence: EmotionValence;
  sortOrder?: number;
}

export interface HomeworkTask {
  id: string;
  patientId: string;
  title: string;
  description: string;
  icon: string;
  kind: "once" | "recurring";
  days: WeekdayShort[];
  due: ISODate | null;
  reminder: string; // 'HH:mm'
  status: "active" | "done";
  agreedOn: ISODate;
  doneMeta: { from: ISODate; to: ISODate; discussed: boolean } | null;
  updatedAt: ISODateTime;
}
export interface HomeworkTaskInput {
  title: string;
  description: string;
  kind: "once" | "recurring";
  days: WeekdayShort[];
  due: ISODate | null;
  reminder: string;
}

export interface WeekSummary {
  moments: {
    total: number;
    previousTotal: number;
    watch: number;
    manual: number;
    byWeekday: number[]; // 7 values, pn..nd
    byPartOfDay: Record<PartOfDay, number[]>; // each 7 values, pn..nd
    topPartOfDay: PartOfDay | null; // null when total 0 or a tie
    topPartOfDayCount: number;
  };
  tasks: { taskId: string; title: string; done: number; planned: number }[]; // active tasks, list order
  tasksDone: number;
  tasksPlanned: number;
}
export interface SharedMoment {
  occurredAt: ISODateTime;
  emotions: string[];
  takenToSession: boolean;
}
export interface SharedNote {
  sharedAt: ISODateTime;
  visibleUntil: ISODateTime;
  sections: { title: string; body: string; moment: SharedMoment | null }[];
}
export type SessionView =
  | { state: "locked"; nextSession: Session | null } // locked view carries no numbers
  | {
      state: "unlocked";
      session: Session;
      window: { from: ISODate; to: ISODate /* inclusive */ };
      summary: WeekSummary;
      sharedNote: SharedNote | null;
    };


export interface StressView {
  window: { from: ISODate; to: ISODate };
  summary: WeekSummary;
}

export interface TaskProgressRow {
  taskId: string;
  title: string;
  percent: number;
  label: string;
}

import type { TimeOfDay } from "../timeOfDay";

export type { TimeOfDay } from "../timeOfDay";

export interface CalendarVisit {
  id: string;
  patientId: string;
  patientAlias: string;
  date: ISODate; // 'YYYY-MM-DD'
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  createdAt: ISODateTime;
  seriesId?: string;
}

export interface CreateVisitInput {
  patientId: string;
  date: ISODate;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  repeatEveryWeeks?: number;
}

export interface UpdateVisitInput {
  patientId: string;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  date?: ISODate;
}
