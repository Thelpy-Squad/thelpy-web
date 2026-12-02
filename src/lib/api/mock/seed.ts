import { CUSTOM_SECTION_ICON, DEFAULT_NOTE_SECTIONS } from "../../catalog/noteSections";
import { parseInstant, toISO } from "../../time";
import type { HomeworkTask, PatientConfig, PatientEmotion, Therapist } from "../types";
import type { MockCompletion, MockDb, MockMoment } from "./store";

/** Warsaw local 'YYYY-MM-DDTHH:mm' -> ISO with offset. */
function w(local: string): string {
  const d = parseInstant(local);
  if (!d) throw new Error("bad seed date " + local);
  return toISO(d);
}

const THERAPIST: Therapist = {
  id: "t-1",
  name: "mgr Marta Wiśniewska",
  firstName: "Marta",
  lastName: "Wiśniewska",
  title: "mgr",
  center: "Centrum psychoterapii",
  email: "m.wisniewska@centrum-spokoj.pl",
};
const CREDENTIALS = { email: "m.wisniewska@centrum-spokoj.pl", password: "hasło-przykładowe" };

export function defaultEmotions(patientId: string): PatientEmotion[] {
  return [
    { id: `${patientId}-calm`, key: "calm", name: "Spokój", valence: "positive", sortOrder: 0 },
    { id: `${patientId}-joy`, key: "joy", name: "Radość", valence: "positive", sortOrder: 1 },
    { id: `${patientId}-anxiety`, key: "anxiety", name: "Lęk / Niepokój", valence: "negative", sortOrder: 2 },
    { id: `${patientId}-sadness`, key: "sadness", name: "Smutek", valence: "negative", sortOrder: 3 },
    { id: `${patientId}-anger`, key: "anger", name: "Złość", valence: "negative", sortOrder: 4 },
    { id: `${patientId}-fatigue`, key: "fatigue", name: "Zmęczenie", valence: "negative", sortOrder: 5 },
  ];
}

export function defaultConfig(patientId: string, updatedAt: string): PatientConfig {
  return {
    patientId,
    widgets: { stress: true, mood: true, homework: true, notes: true },
    noteSections: DEFAULT_NOTE_SECTIONS.map((s) => ({ ...s })),
    updatedAt,
  };
}

function moment(patientId: string, at: string, source: "watch" | "manual" = "watch"): MockMoment {
  return { patientId, occurredAt: w(at), source, emotions: [], takenToSession: false };
}

function completion(patientId: string, taskId: string, at: string): MockCompletion {
  return { patientId, taskId, at: w(at) };
}

/** Therapist + credentials only (T02 empty state). */
export function emptySeed(): MockDb {
  return {
    version: 1,
    therapist: { ...THERAPIST },
    credentials: { ...CREDENTIALS },
    authTokens: [],
    failedLogins: 0,
    patients: [],
    overrides: {},
    pairing: {},
    draft: null,
    nextAliasNumber: 1,
    configs: {},
    tasks: [],
    completions: [],
    moments: [],
    sharedNotes: [],
    viewOpens: {},
    singleVisits: [],
    recurringSeries: [],
    emotions: {},
  };
}

/** The demo dataset (plan section 4.6). All times Europe/Warsaw. */
export function defaultSeed(): MockDb {
  const db = emptySeed();

  db.patients = [
    {
      id: "p-27",
      alias: "P-27",
      status: "active",
      createdAt: w("2025-10-02T12:00"),
      therapyStartDate: "2025-10-03",
      schedule: { weekday: 4, time: "17:00", frequency: "weekly", lengthMinutes: 50 },
      appLinkedAt: w("2025-10-03T17:40"),
      endedAt: null,
    },
    {
      id: "p-31",
      alias: "P-31",
      status: "active",
      createdAt: w("2025-09-04T12:00"),
      therapyStartDate: "2025-09-05",
      schedule: { weekday: 5, time: "12:00", frequency: "weekly", lengthMinutes: 50 },
      appLinkedAt: w("2025-09-05T12:50"),
      endedAt: null,
    },
    {
      id: "p-12",
      alias: "P-12",
      status: "pending",
      createdAt: w("2025-10-15T16:12"),
      therapyStartDate: "2025-10-20",
      schedule: { weekday: 1, time: "10:00", frequency: "weekly", lengthMinutes: 50 },
      appLinkedAt: null,
      endedAt: null,
    },
    {
      id: "p-08",
      alias: "P-08",
      status: "ended",
      createdAt: w("2025-03-05T12:00"),
      therapyStartDate: "2025-03-06",
      schedule: { weekday: 2, time: "09:00", frequency: "weekly", lengthMinutes: 50 },
      appLinkedAt: w("2025-03-06T09:50"),
      endedAt: w("2025-09-25T10:00"),
    },
  ];

  db.overrides = {
    "p-27": [{ originalDate: "2025-10-30", startsAt: "2025-10-31T12:00:00+01:00" }],
  };

  db.pairing = {
    "p-12": {
      code: "H4T9WB",
      createdAt: w("2025-10-15T16:12"),
      expiresAt: w("2025-10-16T16:12"),
      usedAt: null,
    },
  };

  db.draft = {
    id: "d-35",
    alias: "",
    code: {
      code: "K7M4QX",
      createdAt: "2025-10-16T16:12:00+02:00",
      expiresAt: "2025-10-17T16:12:00+02:00",
      usedAt: null,
    },
    defaults: {
      therapyStartDate: "2025-10-20",
      schedule: { weekday: 1, time: "10:00", frequency: "weekly", lengthMinutes: 50 },
    },
  };
  db.nextAliasNumber = 36;

  const cfgAt = w("2025-10-09T17:55");
  db.configs = {
    "p-27": {
      ...defaultConfig("p-27", cfgAt),
      noteSections: [
        ...DEFAULT_NOTE_SECTIONS.map((s) => ({ ...s })),
        { id: "s-air", title: "Jak poszło ćwiczenie oddechu", kind: "custom", icon: CUSTOM_SECTION_ICON },
      ],
    },
    "p-31": defaultConfig("p-31", cfgAt),
    "p-12": defaultConfig("p-12", w("2025-10-15T16:12")),
    "p-08": defaultConfig("p-08", w("2025-03-06T09:00")),
  };

  const taskAt = w("2025-10-09T17:50");
  const tasks: HomeworkTask[] = [
    {
      id: "t-breath",
      patientId: "p-27",
      title: "Oddech 4-7-8 przed snem",
      description:
        "Wdech nosem przez 4 sekundy, zatrzymaj oddech na 7, wydech ustami przez 8. Powtórz cztery razy, już w łóżku.",
      icon: "air",
      kind: "recurring",
      days: ["pn", "wt", "śr", "cz", "pt"],
      due: null,
      reminder: "21:30",
      status: "active",
      agreedOn: "2025-10-09",
      doneMeta: null,
      updatedAt: taskAt,
    },
    {
      id: "t-no",
      patientId: "p-27",
      title: "Powiedzieć „nie” w jednej drobnej sprawie",
      description:
        "Wybierz jedną małą prośbę, której nie chcesz spełnić, i odmów spokojnie, bez długiego tłumaczenia się.",
      icon: "record_voice_over",
      kind: "once",
      days: [],
      due: "2025-10-16",
      reminder: "19:00",
      status: "active",
      agreedOn: "2025-10-09",
      doneMeta: null,
      updatedAt: taskAt,
    },
    {
      id: "t-walk",
      patientId: "p-27",
      title: "Spacer 20 minut bez telefonu",
      description:
        "Wyjdź na krótki spacer i zostaw telefon w domu albo w kieszeni na trybie samolotowym. Zauważ trzy rzeczy, które widzisz po drodze. Nie trzeba niczego zapisywać.",
      icon: "directions_walk",
      kind: "recurring",
      days: ["wt", "sb"],
      due: null,
      reminder: "18:00",
      status: "active",
      agreedOn: "2025-10-09",
      doneMeta: null,
      updatedAt: taskAt,
    },
    {
      id: "t-three",
      patientId: "p-27",
      title: "Zapisać trzy rzeczy, które dziś się udały",
      description: "Wieczorem zapisz trzy drobne rzeczy, które dziś się udały.",
      icon: "edit_note",
      kind: "recurring",
      days: ["pn", "wt", "śr", "cz", "pt", "sb", "nd"],
      due: null,
      reminder: "21:00",
      status: "done",
      agreedOn: "2025-10-03",
      doneMeta: { from: "2025-10-03", to: "2025-10-09", discussed: true },
      updatedAt: taskAt,
    },
    {
      id: "t-sleep",
      patientId: "p-31",
      title: "Zapisywać godzinę zaśnięcia",
      description: "Rano zapisz, o której mniej więcej udało się zasnąć.",
      icon: "bedtime",
      kind: "recurring",
      days: ["pn", "wt", "śr", "cz", "pt", "sb", "nd"],
      due: null,
      reminder: "22:00",
      status: "active",
      agreedOn: "2025-10-10",
      doneMeta: null,
      updatedAt: w("2025-10-10T12:55"),
    },
  ];
  db.tasks = tasks;

  db.completions = [
    completion("p-27", "t-breath", "2025-10-09T22:10"),
    completion("p-27", "t-breath", "2025-10-10T22:05"),
    completion("p-27", "t-breath", "2025-10-13T22:20"),
    completion("p-27", "t-breath", "2025-10-14T21:55"),
    completion("p-27", "t-no", "2025-10-14T12:30"),
    completion("p-27", "t-walk", "2025-10-11T11:00"),
    completion("p-31", "t-sleep", "2025-10-10T22:30"),
    completion("p-31", "t-sleep", "2025-10-11T22:30"),
    completion("p-31", "t-sleep", "2025-10-13T22:30"),
    completion("p-31", "t-sleep", "2025-10-14T22:30"),
    completion("p-31", "t-sleep", "2025-10-16T22:30"),
  ];

  db.moments = [
    // p-27, window 9–15 Oct
    moment("p-27", "2025-10-10T10:05"),
    moment("p-27", "2025-10-12T20:30"),
    {
      patientId: "p-27",
      occurredAt: w("2025-10-14T09:12"),
      source: "watch",
      emotions: ["niepokój", "przytłoczenie"],
      takenToSession: true,
    },
    moment("p-27", "2025-10-14T15:40"),
    moment("p-27", "2025-10-15T07:50", "manual"),
    // p-27, previous window 2–8 Oct
    moment("p-27", "2025-10-02T08:10"),
    moment("p-27", "2025-10-03T09:30"),
    moment("p-27", "2025-10-03T18:45"),
    moment("p-27", "2025-10-04T12:15"),
    moment("p-27", "2025-10-05T21:00"),
    moment("p-27", "2025-10-06T07:40"),
    moment("p-27", "2025-10-07T16:20", "manual"),
    moment("p-27", "2025-10-08T10:50"),
    // p-31
    moment("p-31", "2025-10-13T08:30"),
    moment("p-31", "2025-10-15T19:10", "manual"),
    moment("p-31", "2025-10-06T09:00"),
    moment("p-31", "2025-10-08T17:30"),
  ];

  db.sharedNotes = [
    {
      patientId: "p-27",
      sessionId: "p-27:2025-10-16",
      sharedAt: w("2025-10-16T17:06"),
      visibleUntil: w("2025-10-16T17:50"),
      sections: [
        {
          title: "Co się wydarzyło w tym tygodniu",
          body: "Poniedziałek spokojny. We wtorek telefon od szefa przed 9 i od razu ścisk w brzuchu. W sobotę długi spacer z siostrą.",
          moment: null,
        },
        {
          title: "Jak się z tym czuję",
          body: "Dużo zmęczenia i niepokoju. Ulga po rozmowie z mamą.",
          moment: null,
        },
        {
          title: "O czym chcę porozmawiać na sesji",
          body: "Dlaczego tak trudno mi odmówić w pracy.",
          moment: {
            occurredAt: "2025-10-14T09:12:00+02:00",
            emotions: ["niepokój", "przytłoczenie"],
            takenToSession: true,
          },
        },
      ],
    },
  ];

  db.singleVisits = [];
  db.recurringSeries = [
    {
      id: "s-p27",
      patientId: "p-27",
      patientAlias: "P-27",
      startDate: "2025-10-02",
      startTime: { hour: 17, minute: 0 },
      endTime: { hour: 17, minute: 50 },
      everyWeeks: 1,
      overrides: {},
      createdAt: w("2025-10-02T12:00"),
    },
    {
      id: "s-p31",
      patientId: "p-31",
      patientAlias: "P-31",
      startDate: "2025-09-05",
      startTime: { hour: 12, minute: 0 },
      endTime: { hour: 12, minute: 50 },
      everyWeeks: 1,
      overrides: {},
      createdAt: w("2025-09-04T12:00"),
    },
  ];

  db.emotions = {
    "p-27": defaultEmotions("p-27"),
    "p-31": defaultEmotions("p-31"),
    "p-12": defaultEmotions("p-12"),
    "p-15": defaultEmotions("p-15"),
  };

  return db;
}
