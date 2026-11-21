/* Formatter self-check: asserts every "→" example of plan section 4.4 against the default seed.
 * Run: npm run check:format  (exits non-zero on any mismatch) */
import { MOCK_NOW } from "../src/lib/clock";
import { parseInstant } from "../src/lib/time";
import { defaultSeed } from "../src/lib/api/mock/seed";
import {
  generateSessions,
  orderSummaries,
  orderTasks,
  sessionView,
  summarize,
  upcomingSessions,
} from "../src/lib/api/mock/derive";
import type { PairingCode, Session, SessionView } from "../src/lib/api/types";
import * as f from "../src/lib/format";

let failures = 0;
let passes = 0;
function eq(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passes++;
  } else {
    failures++;
    console.error(`FAIL ${name}\n  expected: ${e}\n  actual:   ${a}`);
  }
}

const NOW = new Date(MOCK_NOW);
const LOCKED_NOW = parseInstant("2025-10-15T12:00")!;
const db = defaultSeed();
const P = (id: string) => db.patients.find((p) => p.id === id)!;
const items = orderSummaries(db.patients.map((p) => summarize(db, p, NOW)));
const p27 = items.find((i) => i.patient.id === "p-27")!;

// Dates and list
eq("formatHeaderDate", f.formatHeaderDate(NOW), "Czwartek, 16 października");
eq("formatPatientsSubtitle", f.formatPatientsSubtitle(NOW, items), "Czwartek, 16 października · 4 osoby, 2 w terapii");
eq("formatPatientsSubtitle(0)", f.formatPatientsSubtitle(NOW, []), "Czwartek, 16 października");
eq("list order", items.map((i) => i.patient.alias), ["P-27", "P-31", "P-12", "P-08"]);
eq("formatTodayCardTitle", f.formatTodayCardTitle(p27), "Dziś o 17:00 sesja z P-27");
eq("toPatientTableRows", f.toPatientTableRows(items, NOW), [
  { alias: "P-27", nextSession: "Dziś, 17:00", status: "active", sessionToday: true, href: "/patients/p-27/config" },
  { alias: "P-31", nextSession: "Pt 17.10, 12:00", status: "active", unlocks: "pt 17.10", href: "/patients/p-31/config" },
  { alias: "P-12", nextSession: "Czeka na połączenie aplikacji", status: "pending", href: "/patients/p-12/connection" },
  { alias: "P-08", nextSession: "—", status: "ended" },
]);

// Codes
const draftCode = db.draft!.code;
const p12Code = db.pairing["p-12"];
eq("formatCode", f.formatCode("K7M4QX"), "K7M-4QX");
eq("codeChars", f.codeChars("K7M4QX"), ["K", "7", "M", "4", "Q", "X"]);
eq("isCodeExpired(draft)", f.isCodeExpired(draftCode, NOW), false);
eq("isCodeExpired(p-12)", f.isCodeExpired(p12Code, NOW), true);
eq("formatCodeRemaining", f.formatCodeRemaining(draftCode, NOW), "Ważny jeszcze 23 h 41 min");
const late: PairingCode = { ...draftCode, expiresAt: "2025-10-16T17:12:00+02:00" };
eq("formatCodeRemaining(<1h)", f.formatCodeRemaining(late, NOW), "Ważny jeszcze 41 min");
eq("formatCodeExpired(today)", f.formatCodeExpired(p12Code, NOW), "Wygasł dziś o 16:12");
eq("formatCodeExpired(yesterday)", f.formatCodeExpired({ ...p12Code, expiresAt: "2025-10-15T16:12:00+02:00" }, NOW), "Wygasł wczoraj o 16:12");
eq("formatCodeExpired(date)", f.formatCodeExpired({ ...p12Code, expiresAt: "2025-10-14T16:12:00+02:00" }, NOW), "Wygasł 14.10 o 16:12");
eq(
  "formatCodeValidityNote",
  f.formatCodeValidityNote(draftCode, NOW),
  "Pacjent może zeskanować QR albo przepisać kod. Kod działa tylko raz i do jutra, 16:12.",
);
eq(
  "formatCodeValidityNote(today)",
  f.formatCodeValidityNote(late, NOW),
  "Pacjent może zeskanować QR albo przepisać kod. Kod działa tylko raz i dziś do 17:12.",
);

// Patient headers and config
eq("formatSavedSubtitle", f.formatSavedSubtitle(P("p-12")), "Zapisano 15 października · czeka na połączenie aplikacji");
eq(
  "formatPatientSubtitle",
  f.formatPatientSubtitle(P("p-27")),
  "W terapii od 3 października · sesje w czwartki o 17:00 · aplikacja połączona",
);
const bi = { ...P("p-27"), schedule: { ...P("p-27").schedule!, frequency: "biweekly" as const } };
eq(
  "formatPatientSubtitle(biweekly)",
  f.formatPatientSubtitle(bi),
  "W terapii od 3 października · sesje co 2 tygodnie w czwartki o 17:00 · aplikacja połączona",
);
const tue = { ...P("p-27"), schedule: { ...P("p-27").schedule!, weekday: 2 as const } };
eq("formatPatientSubtitle(tue)", f.formatPatientSubtitle(tue).split(" · ")[1], "sesje we wtorki o 17:00");
eq("formatScheduleTag", f.formatScheduleTag(P("p-27").schedule!), "Czwartki, 17:00, co tydzień");
eq("formatScheduleTag(biweekly)", f.formatScheduleTag(bi.schedule!), "Czwartki, 17:00, co 2 tygodnie");
eq("toSessionRows", f.toSessionRows(upcomingSessions(db, P("p-27"), NOW).slice(0, 3)), [
  { id: "p-27:2025-10-16", icon: "event", title: "Czwartek 16.10, 17:00", caption: "Widok sesji otworzy się tego dnia" },
  { id: "p-27:2025-10-23", icon: "event", title: "Czwartek 23.10, 17:00", caption: null },
  { id: "p-27:2025-10-30", icon: "event_busy", title: "Piątek 31.10, 12:00", caption: "Przeniesiona z czwartku 30.10" },
]);

// Homework
const tasks27 = orderTasks(db.tasks.filter((t) => t.patientId === "p-27"));
const T = (id: string) => db.tasks.find((t) => t.id === id)!;
eq("homework order", tasks27.map((t) => t.id), ["t-breath", "t-no", "t-walk", "t-three"]);
eq("formatHomeworkSubtitle", f.formatHomeworkSubtitle(tasks27), "3 aktywne zadania · ustalone na sesji 9 października");
eq("formatHomeworkSubtitle(1)", f.formatHomeworkSubtitle([T("t-breath")]).split(" · ")[0], "1 aktywne zadanie");
eq("formatHomeworkSubtitle(5)", f.formatHomeworkSubtitle(Array(5).fill(T("t-breath"))).split(" · ")[0], "5 aktywnych zadań");
eq("formatHomeworkSubtitle(0)", f.formatHomeworkSubtitle([T("t-three")]), "0 aktywnych zadań");
eq("taskScheduleIcon(recurring)", f.taskScheduleIcon(T("t-breath")), "repeat");
eq("taskScheduleIcon(once)", f.taskScheduleIcon(T("t-no")), "event");
eq("formatTaskSchedule(pn–pt)", f.formatTaskSchedule(T("t-breath")), "Cykliczne · pn–pt");
eq("formatTaskSchedule(wt, sb)", f.formatTaskSchedule(T("t-walk")), "Cykliczne · wt, sb");
eq("formatTaskSchedule(once)", f.formatTaskSchedule(T("t-no")), "Jednorazowe · do czwartku 16.10");
eq("formatTaskReminder", f.formatTaskReminder(T("t-breath")), "Przypomnienie 21:30");
eq("formatDoneTaskMeta", f.formatDoneTaskMeta(T("t-three")), "Cykliczne · 3–9 października · omówione na sesji");
eq(
  "formatDoneTaskMeta(cross-month)",
  f.formatDoneTaskMeta({ ...T("t-three"), doneMeta: { from: "2025-09-28", to: "2025-10-04", discussed: false } }),
  "Cykliczne · 28 września – 4 października",
);

// Session view: locked
const lockedView = sessionView(db, P("p-27"), LOCKED_NOW);
eq("locked state", lockedView.state, "locked");
const next = (lockedView as Extract<SessionView, { state: "locked" }>).nextSession!;
eq("locked view has no numbers", Object.keys(lockedView).sort(), ["nextSession", "state"]);
eq("formatLockedSubtitle", f.formatLockedSubtitle(LOCKED_NOW, next), "Środa, 15 października · najbliższa sesja jutro o 17:00");
const tue21: Session = { ...next, startsAt: "2025-10-21T17:00:00+02:00" };
eq("formatLockedSubtitle(later)", f.formatLockedSubtitle(LOCKED_NOW, tue21), "Środa, 15 października · najbliższa sesja we wtorek 21.10 o 17:00");
eq("formatLockedSubtitle(null)", f.formatLockedSubtitle(LOCKED_NOW, null), "Środa, 15 października");
eq("formatUnlockPill", f.formatUnlockPill(next, LOCKED_NOW), "Jutro od 00:00");
const fri24: Session = { ...next, startsAt: "2025-10-24T12:00:00+02:00" };
eq("formatUnlockPill(later)", f.formatUnlockPill(fri24, LOCKED_NOW), "W piątek 24.10 od 00:00");
eq("formatUnlockHeadline", f.formatUnlockHeadline(next), "Widok sesji odblokuje się w czwartek 16.10");
eq("formatUnlockHeadline(wt)", f.formatUnlockHeadline(tue21), "Widok sesji odblokuje się we wtorek 21.10");
eq("formatUnlockHeadline(śr)", f.formatUnlockHeadline({ ...next, startsAt: "2025-10-22T17:00:00+02:00" }), "Widok sesji odblokuje się w środę 22.10");
eq("formatPreviewCaption", f.formatPreviewCaption(next), "Tak będzie wyglądał widok w czwartek");
const p31View = sessionView(db, P("p-31"), NOW);
eq("p-31 locked at default clock", p31View.state, "locked");
if (p31View.state === "locked" && p31View.nextSession) {
  eq("p-31 pill", f.formatUnlockPill(p31View.nextSession, NOW), "Jutro od 00:00");
  eq("p-31 headline", f.formatUnlockHeadline(p31View.nextSession), "Widok sesji odblokuje się w piątek 17.10");
}

// Session view: unlocked
const view = sessionView(db, P("p-27"), NOW);
eq("unlocked state", view.state, "unlocked");
if (view.state === "unlocked") {
  const s = view.summary;
  eq("window", view.window, { from: "2025-10-09", to: "2025-10-15" });
  eq("summary.moments", s.moments, {
    total: 5,
    previousTotal: 8,
    watch: 4,
    manual: 1,
    byWeekday: [0, 2, 1, 0, 1, 0, 1],
    byPartOfDay: {
      morning: [0, 1, 1, 0, 1, 0, 0],
      noon: [0, 0, 0, 0, 0, 0, 0],
      afternoon: [0, 1, 0, 0, 0, 0, 0],
      evening: [0, 0, 0, 0, 0, 0, 1],
    },
    topPartOfDay: "morning",
    topPartOfDayCount: 3,
  });
  eq("sharedNote hidden at 16:31", view.sharedNote, null);
  eq("formatUnlockedSubtitle", f.formatUnlockedSubtitle(view), "Czwartek 16.10 · sesja o 17:00 · tydzień 9–15 października");
  eq("formatSessionLead", f.formatSessionLead(s), "W tym tygodniu 5 momentów stresu, najczęściej rano. Zadania: 6 z 8.");
  eq(
    "formatSessionLead(zero)",
    f.formatSessionLead({ ...s, moments: { ...s.moments, total: 0, topPartOfDay: null }, tasksPlanned: 0 }),
    "W tym tygodniu bez momentów stresu.",
  );
  eq(
    "formatSessionLead(tie)",
    f.formatSessionLead({ ...s, moments: { ...s.moments, total: 2, topPartOfDay: null } }),
    "W tym tygodniu 2 momenty stresu. Zadania: 6 z 8.",
  );
  eq("toStatCards", f.toStatCards(s), [
    { label: "Momenty stresu", value: "5", delta: "3 mniej niż tydzień wcześniej", caption: "4 wychwycone przez zegarek, 1 oznaczony ręcznie" },
    { label: "Zadania domowe", value: "6 z 8", caption: "Wszystkie trzy zadania choć raz wykonane" },
    { label: "Najczęstsza pora", value: "Rano", caption: "3 z 5 momentów między 6:00 a 11:00" },
  ]);
  eq("toStatCards(more)", f.toStatCards({ ...s, moments: { ...s.moments, previousTotal: 2 } })[0].delta, "3 więcej niż tydzień wcześniej");
  eq("toStatCards(same)", f.toStatCards({ ...s, moments: { ...s.moments, previousTotal: 5 } })[0].delta, "Tyle samo co tydzień wcześniej");
  eq("toStatCards(no manual)", f.toStatCards({ ...s, moments: { ...s.moments, manual: 0 } })[0].caption, "4 wychwycone przez zegarek");
  eq(
    "toStatCards(not all)",
    f.toStatCards({ ...s, tasks: s.tasks.map((t, i) => (i === 2 ? { ...t, done: 0 } : t)) })[1].caption,
    "2 z 3 zadań choć raz wykonane",
  );
  eq("toStatCards(no top)", f.toStatCards({ ...s, moments: { ...s.moments, topPartOfDay: null } })[2], { label: "Najczęstsza pora", value: "—" });
  eq("DAY_LABELS", f.DAY_LABELS, ["pn", "wt", "śr", "cz", "pt", "sb", "nd"]);
  eq("toDayBars", f.toDayBars(s), [
    { label: "pn", value: 0 }, { label: "wt", value: 2 }, { label: "śr", value: 1 }, { label: "cz", value: 0 },
    { label: "pt", value: 1 }, { label: "sb", value: 0 }, { label: "nd", value: 1 },
  ]);
  eq("toHeatRows", f.toHeatRows(s), [
    { label: "Rano", values: [0, 1, 1, 0, 1, 0, 0] },
    { label: "Południe", values: [0, 0, 0, 0, 0, 0, 0] },
    { label: "Popołudnie", values: [0, 1, 0, 0, 0, 0, 0] },
    { label: "Wieczór", values: [0, 0, 0, 0, 0, 0, 1] },
  ]);
  eq("formatDayChartLabel", f.formatDayChartLabel(view.window), "Liczba momentów stresu w dniach od 9 do 15 października");
  eq("formatDayChartLabel(cross)", f.formatDayChartLabel({ from: "2025-09-28", to: "2025-10-04" }), "Liczba momentów stresu w dniach od 28 września do 4 października");
  eq("HEATMAP_LABEL", f.HEATMAP_LABEL, "Liczba momentów stresu według pory dnia i dnia tygodnia");
  eq("toTaskProgressRows", f.toTaskProgressRows(s), [
    { taskId: "t-breath", title: "Oddech 4-7-8 przed snem", percent: 80, label: "4 z 5" },
    { taskId: "t-no", title: "Powiedzieć „nie” w jednej drobnej sprawie", percent: 100, label: "1 z 1" },
    { taskId: "t-walk", title: "Spacer 20 minut bez telefonu", percent: 50, label: "1 z 2" },
  ]);
}

// Shared note
const at1710 = parseInstant("2025-10-16T17:10")!;
const at1755 = parseInstant("2025-10-16T17:55")!;
const shared = sessionView(db, P("p-27"), at1710);
eq("sharedNote visible at 17:10", shared.state === "unlocked" && shared.sharedNote !== null, true);
const gone = sessionView(db, P("p-27"), at1755);
eq("sharedNote gone at 17:55", gone.state === "unlocked" && gone.sharedNote === null, true);
if (shared.state === "unlocked" && shared.sharedNote) {
  eq("formatSharedAt", f.formatSharedAt(shared.sharedNote), "Pokazane o 17:06 · zniknie po sesji");
  eq("formatMomentLabel", f.formatMomentLabel(shared.sharedNote.sections[2].moment!), "Moment: wtorek, 9:12");
}

// Sessions sanity
eq("p-27 moved session", generateSessions(db, P("p-27"), NOW).find((x) => x.id === "p-27:2025-10-30")?.movedFrom, "2025-10-30T17:00:00+01:00");

console.log(`format-check: ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
