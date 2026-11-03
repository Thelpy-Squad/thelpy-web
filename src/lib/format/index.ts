// Polish formatters. Pure; pass `now` explicitly (from now() in @/lib/clock).
export { formatHeaderDate } from "./dates";
export {
  formatPatientsSubtitle,
  formatTodayCardTitle,
  toPatientTableRows,
  formatSavedSubtitle,
  formatPatientSubtitle,
  formatScheduleTag,
  type PatientRow,
} from "./patients";
export {
  formatCode,
  codeChars,
  isCodeExpired,
  formatCodeRemaining,
  formatCodeExpired,
  formatCodeValidityNote,
} from "./code";
export { toSessionRows, type SessionRow } from "./sessions";
export {
  formatHomeworkSubtitle,
  taskScheduleIcon,
  formatDays,
  formatTaskSchedule,
  formatTaskReminder,
  formatDoneTaskMeta,
} from "./homework";
export {
  formatLockedSubtitle,
  formatUnlockPill,
  formatUnlockHeadline,
  formatPreviewCaption,
  formatUnlockedSubtitle,
  formatSessionLead,
  formatStressLead,
  formatSessionTasksLead,
  toStatCards,
  toStressStatCards,
  toTaskStatCard,
  DAY_LABELS,
  toDayBars,
  toHeatRows,
  formatDayChartLabel,
  HEATMAP_LABEL,
  toTaskProgressRows,
  formatSharedAt,
  formatMomentLabel,
  type StatCardData,
  type TaskProgressRow,
} from "./sessionView";
export { dayRange } from "./polish";
