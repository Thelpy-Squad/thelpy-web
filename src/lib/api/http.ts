import type { ApiClient } from "./client";
import { ApiError } from "./errors";

/*
 * HTTP client stub. Every method throws ApiError('not_implemented').
 * Intended REST endpoints (JSON, cookie session, base = NEXT_PUBLIC_API_URL):
 *   POST   /auth/login                         { email, password } -> LoginResult
 *   POST   /auth/logout
 *   GET    /auth/me                            -> Therapist | 401
 *   GET    /patients                           -> PatientSummary[]
 *   GET    /patients/:id                       -> PatientSummary | 404
 *   POST   /patients/draft                     -> PatientDraft (idempotent)
 *   POST   /patients                           NewPatientInput -> Patient
 *   POST   /patients/:id/end                   -> 204
 *   GET    /patients/:id/pairing               -> PairingCode | null
 *   POST   /patients/:id/pairing               -> PairingCode (regenerate)
 *   GET    /patients/:id/config                -> PatientConfig
 *   PUT    /patients/:id/config                PatientConfigInput -> PatientConfig
 *   GET    /patients/:id/sessions?upcoming=N   -> Session[]
 *   GET    /patients/:id/session-view          -> SessionView
 *   POST   /patients/:id/sessions/:sid/opened  -> 204
 *   GET    /patients/:id/homework              -> HomeworkTask[]
 *   POST   /patients/:id/homework              HomeworkTaskInput -> HomeworkTask
 *   PUT    /patients/:id/homework/:tid         HomeworkTaskInput -> HomeworkTask
 *   POST   /patients/:id/homework/:tid/restore -> HomeworkTask
 *   GET    /patients/:id/stress                -> StressView
 */
export function createHttpApi(baseUrl: string): ApiClient {
  const ni = (what: string) => async (): Promise<never> => {
    throw new ApiError("not_implemented", `${what} (${baseUrl || "no base URL"})`);
  };
  return {
    auth: {
      login: ni("auth.login"),
      logout: ni("auth.logout"),
      me: ni("auth.me"),
      demoCredentials: () => null,
    },
    patients: {
      list: ni("patients.list"),
      get: ni("patients.get"),
      getDraft: ni("patients.getDraft"),
      create: ni("patients.create"),
      endTherapy: ni("patients.endTherapy"),
    },
    pairing: { get: ni("pairing.get"), regenerate: ni("pairing.regenerate") },
    config: { get: ni("config.get"), save: ni("config.save") },
    sessions: {
      upcoming: ni("sessions.upcoming"),
      getView: ni("sessions.getView"),
      recordViewOpened: ni("sessions.recordViewOpened"),
    },
    homework: {
      list: ni("homework.list"),
      create: ni("homework.create"),
      update: ni("homework.update"),
      restore: ni("homework.restore"),
      getProgress: ni("homework.getProgress"),
    },
    stress: {
      getView: ni("stress.getView"),
    },
    visits: {
      list: ni("visits.list"),
      create: ni("visits.create"),
      update: ni("visits.update"),
      delete: ni("visits.delete"),
      deleteSeries: ni("visits.deleteSeries"),
    },
  };
}
