import type { PartOfDay, Session, SessionView, SharedMoment, SharedNote, WeekSummary } from "../api/types";
import { formatHeaderDate, relativeDay } from "./dates";
import {
  WEEKDAY_ACCUSATIVE,
  WEEKDAY_NOMINATIVE,
  capitalize,
  dateOf,
  dayRange,
  ddmm,
  hm,
  plural,
  prepositionW,
  wdIndex,
} from "./polish";

type UnlockedView = Extract<SessionView, { state: "unlocked" }>;

/** 'w czwartek 16.10' / 'we wtorek 21.10' */
function onDay(date: string): string {
  const i = wdIndex(date);
  return `${prepositionW(i)} ${WEEKDAY_ACCUSATIVE[i]} ${ddmm(date)}`;
}

/** 'Środa, 15 października · najbliższa sesja jutro o 17:00' (null -> date only) */
export function formatLockedSubtitle(now: Date, next: Session | null): string {
  const head = formatHeaderDate(now);
  if (!next) return head;
  const date = dateOf(next.startsAt);
  const rel = relativeDay(date, now);
  const when = rel === "today" ? "dziś" : rel === "tomorrow" ? "jutro" : onDay(date);
  return `${head} · najbliższa sesja ${when} o ${hm(next.startsAt)}`;
}

/** 'Jutro od 00:00' / 'W piątek 24.10 od 00:00' */
export function formatUnlockPill(next: Session, now: Date): string {
  const date = dateOf(next.startsAt);
  const rel = relativeDay(date, now);
  if (rel === "tomorrow") return "Jutro od 00:00";
  if (rel === "today") return "Dziś od 00:00";
  return `${capitalize(onDay(date))} od 00:00`;
}

/** 'Widok sesji odblokuje się w czwartek 16.10' */
export function formatUnlockHeadline(next: Session): string {
  return `Widok sesji odblokuje się ${onDay(dateOf(next.startsAt))}`;
}

/** 'Tak będzie wyglądał widok w czwartek' */
export function formatPreviewCaption(next: Session): string {
  const i = wdIndex(dateOf(next.startsAt));
  return `Tak będzie wyglądał widok ${prepositionW(i)} ${WEEKDAY_ACCUSATIVE[i]}`;
}

/** 'Czwartek 16.10 · sesja o 17:00 · tydzień 9–15 października' */
export function formatUnlockedSubtitle(view: UnlockedView): string {
  const date = dateOf(view.session.startsAt);
  return `${capitalize(WEEKDAY_NOMINATIVE[wdIndex(date)])} ${ddmm(date)} · sesja o ${hm(view.session.startsAt)} · tydzień ${dayRange(view.window.from, view.window.to)}`;
}

const PART_ADVERB: Record<PartOfDay, string> = {
  morning: "rano",
  noon: "w południe",
  afternoon: "po południu",
  evening: "wieczorem",
};
const PART_LABEL: Record<PartOfDay, string> = {
  morning: "Rano",
  noon: "Południe",
  afternoon: "Popołudnie",
  evening: "Wieczór",
};
const PART_RANGE: Record<PartOfDay, string> = {
  morning: "między 6:00 a 11:00",
  noon: "między 11:00 a 14:00",
  afternoon: "między 14:00 a 18:00",
  evening: "między 18:00 a 6:00",
};
const PART_ORDER: PartOfDay[] = ["morning", "noon", "afternoon", "evening"];

/** 'W tym tygodniu 5 momentów stresu, najczęściej rano. Zadania: 6 z 8.' */
export function formatSessionLead(summary: WeekSummary): string {
  const m = summary.moments;
  let first: string;
  if (m.total === 0) first = "W tym tygodniu bez momentów stresu.";
  else {
    const noun = plural(m.total, "moment stresu", "momenty stresu", "momentów stresu");
    const top = m.topPartOfDay ? `, najczęściej ${PART_ADVERB[m.topPartOfDay]}` : "";
    first = `W tym tygodniu ${m.total} ${noun}${top}.`;
  }
  if (summary.tasksPlanned === 0) return first;
  return `${first} Zadania: ${summary.tasksDone} z ${summary.tasksPlanned}.`;
}

export interface StatCardData {
  label: string;
  value: string;
  delta?: string;
  caption?: string;
}

const COUNT_WORDS: Record<number, string> = { 3: "trzy", 4: "cztery" };

function tasksCaption(summary: WeekSummary): string | undefined {
  const n = summary.tasks.length;
  if (n === 0) return undefined;
  const k = summary.tasks.filter((t) => t.done > 0).length;
  if (k === n) {
    if (n === 1) return "Zadanie choć raz wykonane";
    if (n === 2) return "Oba zadania choć raz wykonane";
    if (COUNT_WORDS[n]) return `Wszystkie ${COUNT_WORDS[n]} zadania choć raz wykonane`;
    return "Wszystkie zadania choć raz wykonane";
  }
  return `${k} z ${n} ${n === 1 ? "zadania" : "zadań"} choć raz wykonane`;
}

/** The three T06 stat cards. */
export function toStatCards(summary: WeekSummary): StatCardData[] {
  const m = summary.moments;
  const diff = m.total - m.previousTotal;
  const delta =
    diff < 0
      ? `${-diff} mniej niż tydzień wcześniej`
      : diff > 0
        ? `${diff} więcej niż tydzień wcześniej`
        : "Tyle samo co tydzień wcześniej";
  const sources: string[] = [];
  if (m.watch > 0) sources.push(`${m.watch} ${plural(m.watch, "wychwycony", "wychwycone", "wychwyconych")} przez zegarek`);
  if (m.manual > 0) sources.push(`${m.manual} ${plural(m.manual, "oznaczony", "oznaczone", "oznaczonych")} ręcznie`);

  const stress: StatCardData = { label: "Momenty stresu", value: String(m.total), delta };
  if (sources.length) stress.caption = sources.join(", ");

  const tasks: StatCardData = { label: "Zadania domowe", value: `${summary.tasksDone} z ${summary.tasksPlanned}` };
  const tc = tasksCaption(summary);
  if (tc) tasks.caption = tc;

  const top: StatCardData = m.topPartOfDay
    ? {
        label: "Najczęstsza pora",
        value: PART_LABEL[m.topPartOfDay],
        caption: `${m.topPartOfDayCount} z ${m.total} ${m.total === 1 ? "momentu" : "momentów"} ${PART_RANGE[m.topPartOfDay]}`,
      }
    : { label: "Najczęstsza pora", value: "—" };

  return [stress, tasks, top];
}

export const DAY_LABELS = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

/** DayBarChart days. */
export function toDayBars(summary: WeekSummary): { label: string; value: number }[] {
  return DAY_LABELS.map((label, i) => ({ label, value: summary.moments.byWeekday[i] ?? 0 }));
}

/** TimeHeatmap rows: Rano, Południe, Popołudnie, Wieczór. */
export function toHeatRows(summary: WeekSummary): { label: string; values: number[] }[] {
  return PART_ORDER.map((p) => ({ label: PART_LABEL[p], values: [...summary.moments.byPartOfDay[p]] }));
}

/** 'Liczba momentów stresu w dniach od 9 do 15 października' */
export function formatDayChartLabel(window: { from: string; to: string }): string {
  const range = dayRange(window.from, window.to);
  // dayRange gives '9–15 października' or '28 września – 4 października'
  const [a, b] = range.includes(" – ") ? range.split(" – ") : range.split("–");
  return `Liczba momentów stresu w dniach od ${a} do ${b}`;
}

export const HEATMAP_LABEL = "Liczba momentów stresu według pory dnia i dnia tygodnia";

export interface TaskProgressRow {
  taskId: string;
  title: string;
  percent: number;
  label: string;
}

/** '.t-trow' rows: percent 0..100 and '4 z 5'. */
export function toTaskProgressRows(summary: WeekSummary): TaskProgressRow[] {
  return summary.tasks.map((t) => ({
    taskId: t.taskId,
    title: t.title,
    percent: t.planned === 0 ? 0 : Math.round((t.done / t.planned) * 100),
    label: `${t.done} z ${t.planned}`,
  }));
}

/** 'Pokazane o 17:06 · zniknie po sesji' */
export function formatSharedAt(note: SharedNote): string {
  return `Pokazane o ${hm(note.sharedAt)} · zniknie po sesji`;
}

/** 'Moment: wtorek, 9:12' */
export function formatMomentLabel(moment: SharedMoment): string {
  return `Moment: ${WEEKDAY_NOMINATIVE[wdIndex(dateOf(moment.occurredAt))]}, ${hm(moment.occurredAt)}`;
}


/** 'W tym tygodniu 5 momentów stresu, najczęściej rano.' */
export function formatStressLead(moments: WeekSummary["moments"]): string {
  if (moments.total === 0) return "W tym tygodniu bez zarejestrowanych momentów stresu.";
  const noun = plural(moments.total, "moment stresu", "momenty stresu", "momentów stresu");
  const top = moments.topPartOfDay ? `, najczęściej ${PART_ADVERB[moments.topPartOfDay]}` : "";
  return `W tym tygodniu ${moments.total} ${noun}${top}.`;
}

/** Lead for the session overview: tasks focus. */
export function formatSessionTasksLead(summary: WeekSummary): string {
  if (summary.tasksPlanned === 0) return "Brak zaplanowanych zadań domowych na ten tydzień.";
  return `Zadania domowe w tym tygodniu: wykonano ${summary.tasksDone} z ${summary.tasksPlanned}.`;
}

function formatDelta(diff: number): string {
  if (diff === 0) return "Tyle samo co tydzień wcześniej";
  if (diff > 0) return `${diff} więcej niż tydzień wcześniej`;
  return `${-diff} mniej niż tydzień wcześniej`;
}

/** The three stress stat cards for the dedicated stress moments tab. */
export function toStressStatCards(summary: WeekSummary): StatCardData[] {
  const m = summary.moments;
  const diff = m.total - m.previousTotal;
  const delta = formatDelta(diff);
  const sources = [
    m.watch > 0 && `${m.watch} ${plural(m.watch, "wychwycony", "wychwycone", "wychwyconych")} przez zegarek`,
    m.manual > 0 && `${m.manual} ${plural(m.manual, "oznaczony", "oznaczone", "oznaczonych")} ręcznie`,
  ].filter((s): s is string => Boolean(s));

  const stress: StatCardData = { label: "Momenty stresu", value: String(m.total), delta };
  if (sources.length) stress.caption = sources.join(", ");

  const top: StatCardData = m.topPartOfDay
    ? {
        label: "Najczęstsza pora",
        value: PART_LABEL[m.topPartOfDay],
        caption: `${m.topPartOfDayCount} z ${m.total} ${m.total === 1 ? "momentu" : "momentów"} ${PART_RANGE[m.topPartOfDay]}`,
      }
    : { label: "Najczęstsza pora", value: "—" };

  return [stress, top];
}

/** Task stat card for session view. */
export function toTaskStatCard(summary: WeekSummary): StatCardData {
  const tasks: StatCardData = { label: "Zadania domowe", value: `${summary.tasksDone} z ${summary.tasksPlanned}` };
  const tc = tasksCaption(summary);
  if (tc) tasks.caption = tc;
  return tasks;
}
