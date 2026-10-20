import type { HomeworkTask, WeekdayShort } from "../api/types";
import { WEEKDAY_GENITIVE, WEEKDAY_SHORT, dayMonth, dayRange, ddmm, hmFromString, plural, wdIndex } from "./polish";

/** '3 aktywne zadania · ustalone na sesji 9 października' / '0 aktywnych zadań' */
export function formatHomeworkSubtitle(tasks: HomeworkTask[]): string {
  const active = tasks.filter((t) => t.status === "active");
  const n = active.length;
  const count = `${n} ${plural(n, "aktywne zadanie", "aktywne zadania", "aktywnych zadań")}`;
  if (n === 0) return count;
  const latest = active.map((t) => t.agreedOn).sort().pop() as string;
  return `${count} · ustalone na sesji ${dayMonth(latest)}`;
}

/** 'repeat' for recurring, 'event' for once. */
export function taskScheduleIcon(task: Pick<HomeworkTask, "kind">): "repeat" | "event" {
  return task.kind === "recurring" ? "repeat" : "event";
}

/** 'pn–pt', 'wt, sb', 'pn–śr, pt' (runs of >= 3 consecutive days joined with an en dash). */
export function formatDays(days: WeekdayShort[]): string {
  const idx = WEEKDAY_SHORT.map((d, i) => (days.includes(d as WeekdayShort) ? i : -1)).filter((i) => i >= 0);
  const parts: string[] = [];
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    if (j - i >= 2) parts.push(`${WEEKDAY_SHORT[idx[i]]}–${WEEKDAY_SHORT[idx[j]]}`);
    else for (let k = i; k <= j; k++) parts.push(WEEKDAY_SHORT[idx[k]]);
    i = j + 1;
  }
  return parts.join(", ");
}

/** 'Cykliczne · pn–pt' / 'Jednorazowe · do czwartku 16.10' */
export function formatTaskSchedule(task: Pick<HomeworkTask, "kind" | "days" | "due">): string {
  if (task.kind === "recurring") return `Cykliczne · ${formatDays(task.days)}`;
  if (!task.due) return "Jednorazowe";
  return `Jednorazowe · do ${WEEKDAY_GENITIVE[wdIndex(task.due)]} ${ddmm(task.due)}`;
}

/** 'Przypomnienie 21:30' */
export function formatTaskReminder(task: Pick<HomeworkTask, "reminder">): string {
  return `Przypomnienie ${hmFromString(task.reminder)}`;
}

/** 'Cykliczne · 3–9 października · omówione na sesji' */
export function formatDoneTaskMeta(task: HomeworkTask): string {
  const kind = task.kind === "recurring" ? "Cykliczne" : "Jednorazowe";
  if (!task.doneMeta) return kind;
  const range = dayRange(task.doneMeta.from, task.doneMeta.to);
  return task.doneMeta.discussed ? `${kind} · ${range} · omówione na sesji` : `${kind} · ${range}`;
}
