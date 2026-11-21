import type { Patient, PatientSummary, ScheduleRule } from "../api/types";
import { localDate } from "../time";
import { formatHeaderDate } from "./dates";
import {
  WEEKDAY_PLURAL,
  WEEKDAY_SHORT,
  capitalize,
  dateOf,
  dayMonth,
  ddmm,
  hm,
  hmFromString,
  plural,
  prepositionW,
  wdIndex,
  wdIndexOfRule,
} from "./polish";

/** 'Czwartek, 16 października · 4 osoby, 2 w terapii' (0 items -> date only). */
export function formatPatientsSubtitle(now: Date, items: PatientSummary[]): string {
  const date = formatHeaderDate(now);
  if (items.length === 0) return date;
  const n = items.length;
  const active = items.filter((i) => i.patient.status === "active").length;
  return `${date} · ${n} ${plural(n, "osoba", "osoby", "osób")}, ${active} w terapii`;
}

/** 'Dziś o 17:00 sesja z P-27' */
export function formatTodayCardTitle(item: PatientSummary): string {
  const s = item.sessionToday ?? item.nextSession;
  return `Dziś o ${s ? hm(s.startsAt) : ""} sesja z ${item.patient.alias}`;
}

export interface PatientRow {
  alias: string;
  nextSession?: string;
  status: "active" | "ended" | "pending";
  sessionToday?: boolean;
  unlocks?: string;
  href?: string;
}

/** Rows for ds PatientTable. */
export function toPatientTableRows(items: PatientSummary[], now: Date): PatientRow[] {
  const today = localDate(now);
  return items.map(({ patient, nextSession, sessionToday }) => {
    const base = `/patients/${patient.id}`;
    if (patient.status === "pending") {
      return {
        alias: patient.alias,
        nextSession: "Czeka na połączenie aplikacji",
        status: "pending",
        href: `${base}/connection`,
      };
    }
    if (patient.status === "ended" || !nextSession) {
      return {
        alias: patient.alias,
        nextSession: "—",
        status: patient.status,
        ...(patient.status === "active" ? { href: `${base}/config` } : {}),
      };
    }
    const date = dateOf(nextSession.startsAt);
    if (sessionToday || date === today) {
      return {
        alias: patient.alias,
        nextSession: `Dziś, ${hm(nextSession.startsAt)}`,
        status: "active",
        sessionToday: true,
        href: `${base}/config`,
      };
    }
    const short = WEEKDAY_SHORT[wdIndex(date)];
    return {
      alias: patient.alias,
      nextSession: `${capitalize(short)} ${ddmm(date)}, ${hm(nextSession.startsAt)}`,
      status: "active",
      unlocks: `${short} ${ddmm(date)}`,
      href: `${base}/config`,
    };
  });
}

/** 'Zapisano 15 października · czeka na połączenie aplikacji' */
export function formatSavedSubtitle(patient: Patient): string {
  return `Zapisano ${dayMonth(dateOf(patient.createdAt))} · czeka na połączenie aplikacji`;
}

function scheduleClause(rule: ScheduleRule | null): string {
  if (!rule) return "brak stałego terminu sesji";
  const i = wdIndexOfRule(rule.weekday);
  const every = rule.frequency === "biweekly" ? "co 2 tygodnie " : "";
  return `sesje ${every}${prepositionW(i)} ${WEEKDAY_PLURAL[i]} o ${hmFromString(rule.time)}`;
}

/** 'W terapii od 3 października · sesje w czwartki o 17:00 · aplikacja połączona' */
export function formatPatientSubtitle(patient: Patient): string {
  const app = patient.appLinkedAt ? "aplikacja połączona" : "czeka na połączenie aplikacji";
  return `W terapii od ${dayMonth(patient.therapyStartDate)} · ${scheduleClause(patient.schedule)} · ${app}`;
}

/** 'Czwartki, 17:00, co tydzień' / '…, co 2 tygodnie' */
export function formatScheduleTag(rule: ScheduleRule): string {
  const i = wdIndexOfRule(rule.weekday);
  const freq = rule.frequency === "biweekly" ? "co 2 tygodnie" : "co tydzień";
  return `${capitalize(WEEKDAY_PLURAL[i])}, ${hmFromString(rule.time)}, ${freq}`;
}
