import type {
  CalendarVisit,
  CreateVisitInput,
  UpdateVisitInput,
  HomeworkTask,
  HomeworkTaskInput,
  LoginResult,
  NewPatientInput,
  NoteSectionConfig,
  PairingCode,
  Patient,
  PatientConfig,
  PatientConfigInput,
  PatientDraft,
  PatientEmotion,
  PatientSummary,
  Session,
  SessionView,
  StressView,
  TaskProgressRow,
  Therapist,
  UpdateTherapistInput,
  GoogleAuthInput,
} from "./types";

/** The only way screens talk to data. Mock now (localStorage), HTTP later. Plan section 4.2. */
export interface ApiClient {
  auth: {
    /** Sets the session cookie on success. */
    login(email: string, password: string): Promise<LoginResult>;
    loginGoogle(input: GoogleAuthInput): Promise<LoginResult>;
    logout(): Promise<void>;
    me(): Promise<Therapist | null>;
    updateProfile(input: UpdateTherapistInput): Promise<Therapist>;
    /** Mock: the T01 sample pair; http: null. Synchronous. */
    demoCredentials(): { email: string; password: string } | null;
  };
  patients: {
    /** Active by nextSession.startsAt asc, then pending by createdAt desc, then ended by endedAt desc. */
    list(): Promise<PatientSummary[]>;
    get(patientId: string): Promise<PatientSummary | null>;
    /** Idempotent: returns the open draft if one exists, else creates one (StrictMode-safe). */
    getDraft(): Promise<PatientDraft>;
    /** Consumes the draft; the new patient is 'pending' with the draft's code and the default config. */
    create(input: NewPatientInput): Promise<Patient>;
    /** Status 'ended', endedAt now; deletes the patient's moments and completions. */
    endTherapy(patientId: string): Promise<void>;
    delete(patientId: string): Promise<void>;
  };
  pairing: {
    get(patientId: string): Promise<PairingCode | null>;
    /** Old code dead; createdAt now. */
    regenerate(patientId: string): Promise<PairingCode>;
  };
  config: {
    get(patientId: string): Promise<PatientConfig>;
    /** Validation: at most 6 sections, the 3 defaults kept. */
    save(patientId: string, input: PatientConfigInput): Promise<PatientConfig>;
    saveWidgets(patientId: string, widgets: PatientConfig["widgets"]): Promise<PatientConfig>;
    saveNoteSections(patientId: string, noteSections: NoteSectionConfig[]): Promise<PatientConfig>;
    getEmotions(patientId: string): Promise<PatientEmotion[]>;
    saveEmotions(patientId: string, emotions: PatientEmotion[]): Promise<PatientEmotion[]>;
  };
  sessions: {
    /** Non-cancelled, local date >= today, ascending. */
    upcoming(patientId: string, limit: number): Promise<Session[]>;
    getView(patientId: string): Promise<SessionView>;
    /** Idempotent per session. */
    recordViewOpened(patientId: string, sessionId: string): Promise<void>;
  };
  homework: {
    /** Active first (agreedOn asc, then seed order), then done. */
    list(patientId: string): Promise<HomeworkTask[]>;
    /** Icon 'task_alt'; agreedOn = date of the latest session <= today, else today. */
    create(patientId: string, input: HomeworkTaskInput): Promise<HomeworkTask>;
    update(patientId: string, taskId: string, input: HomeworkTaskInput): Promise<HomeworkTask>;
    /** done -> active, doneMeta null. */
    restore(patientId: string, taskId: string): Promise<HomeworkTask>;
    /** Current weekly completion progress for active tasks. */
    getProgress(patientId: string): Promise<TaskProgressRow[]>;
  };
  stress: {
    /** Weekly stress view: always returns the active window and moments summary. */
    getView(patientId: string): Promise<StressView>;
  };
  visits: {
    list(monthOrDate?: string): Promise<CalendarVisit[]>;
    create(input: CreateVisitInput): Promise<CalendarVisit>;
    update(visitId: string, input: UpdateVisitInput): Promise<CalendarVisit>;
    delete(visitId: string): Promise<void>;
    deleteSeries(seriesId: string): Promise<void>;
  };
}
