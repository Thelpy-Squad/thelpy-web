import { clearSessionCookie, writeSessionCookie } from "../auth/cookie";
import { now } from "../clock";
import { addDays, localDate, toISO, zoned } from "../time";
import { formatTime, fromMinutes, parseTime, toMinutes, validateVisitTimes } from "../timeOfDay";
import type { ApiClient } from "./client";
import { ApiError } from "./errors";
import {
  buildWeekSummary,
  deriveScheduleRule,
  mapEmotionDto,
  mapPairingDtoToCode,
  mapPatientConfig,
  mapPatientFromDto,
  mapTaskDefinitionDto,
  mapTaskProgressDto,
  mapTherapistProfile,
  mapVisitDtoToCalendarVisit,
  mapVisitDtoToSession,
  orderHomeworkTasks,
  orderPatientSummaries,
  summarizeBackendPatient,
  toCreateTaskDto,
  toEmotionDto,
  toNoteSectionDtos,
  toNoteSectionDtosFromList,
  toUpdateGeneralConfigDto,
  toUpdateTaskDto,
  toUpdateWidgetsDto,
  validateNewPatientInput,
  validateNoteSectionsInput,
  validatePatientConfigInput,
  type BackendCalendarVisitDto,
  type BackendGeneralConfigDto,
  type BackendLoginResultDto,
  type BackendNoteSectionDto,
  type BackendPatientDraftDto,
  type BackendPatientEmotionDto,
  type BackendPatientResponseDto,
  type BackendPatientSummaryDto,
  type BackendStressAnalyticsDto,
  type BackendTaskDefinitionDto,
  type BackendTherapistProfileDto,
  type BackendWeeklyTaskProgressDto,
} from "./http/mappers";
import {
  clearActiveHttpDraftId,
  clearFallbackDraft,
  defaultNewPatientDefaults,
  getActiveHttpDraftId,
  getFallbackSchedule,
  getFallbackSharedNote,
  getFallbackTherapistProfile,
  recordFallbackViewOpened,
  removeFallbackSchedule,
  saveActiveHttpDraftId,
  saveFallbackSchedule,
  saveFallbackTherapistProfile,
} from "./http/mockFallback";
import { HttpError, createHttpRequester } from "./http/request";
import {
  enumerateDates,
  findFirstSessionDate,
  findSeriesConflict,
  findSingleVisitConflict,
  getMonthVisitRange,
  latestSessionDateFromSessions,
  weekWindowFromSessions,
} from "./http/visitsHelpers";
import type { PatientDraft, PatientSummary, Session, Therapist } from "./types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createHttpApi(baseUrl: string): ApiClient {
  const request = createHttpRequester(baseUrl);
  let inFlightDraft: Promise<PatientDraft> | null = null;

  async function fetchVisitsInRange(from: string, to: string): Promise<BackendCalendarVisitDto[]> {
    return request<BackendCalendarVisitDto[]>(
      `/visits?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    );
  }

  async function fetchPatientContext(patientId: string, at: Date): Promise<{
    patientDto: BackendPatientResponseDto;
    allSessions: Session[];
    summary: PatientSummary;
    window: { from: string; to: string };
  }> {
    const today = localDate(at);
    const visitsPromise = fetchVisitsInRange(addDays(today, -60), addDays(today, 90));
    const patientPromise = request<BackendPatientResponseDto>(`/patients/${encodeURIComponent(patientId)}`);

    const [patientDto, visits] = await Promise.all([patientPromise, visitsPromise]);
    const patientVisits = visits.filter((v) => v.patientId === patientId);
    const schedule = deriveScheduleRule(patientVisits, at, getFallbackSchedule(patientId));
    const patient = mapPatientFromDto(patientDto, schedule, at);
    const summary = summarizeBackendPatient(patient, patientVisits, at);

    const allSessions = patientVisits
      .filter((v) => v.status !== "CANCELLED")
      .map(mapVisitDtoToSession)
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

    const window = summary.nextSession
      ? weekWindowFromSessions(allSessions, summary.nextSession)
      : { from: addDays(today, -6), to: today };

    return { patientDto, allSessions, summary, window };
  }

  async function fetchStressBundle(patientId: string, from: string, to: string) {
    const dates = enumerateDates(from, to);
    const encodedId = encodeURIComponent(patientId);
    const [totalAnalytics, perDayList] = await Promise.all([
      request<BackendStressAnalyticsDto>(`/patients/${encodedId}/stress?from=${from}&to=${to}`),
      Promise.all(
        dates.map(async (date) => ({
          date,
          analytics: await request<BackendStressAnalyticsDto>(
            `/patients/${encodedId}/stress?from=${date}&to=${date}`,
          ),
        })),
      ),
    ]);
    return { totalAnalytics, perDayList };
  }

  async function fetchOrderedActiveTaskIds(patientId: string, at: Date): Promise<string[]> {
    const activeDtos = await request<BackendTaskDefinitionDto[]>(
      `/patients/${encodeURIComponent(patientId)}/config/tasks?activeOnly=true`,
    );
    const mapped = orderHomeworkTasks(activeDtos.map((dto) => mapTaskDefinitionDto(dto, at)));
    return mapped.map((t) => t.id);
  }

  return {
    auth: {
      login: async (email, password) => {
        try {
          const result = await request<BackendLoginResultDto>("/auth/login", {
            method: "POST",
            body: { email: email.trim(), password },
            skipAuthHeader: true,
          });
          if (!result.ok || !result.therapist) {
            return { ok: false, error: "invalid_credentials" };
          }
          if (result.token) {
            writeSessionCookie(result.token);
          }
          const fallback = getFallbackTherapistProfile();
          return { ok: true, therapist: mapTherapistProfile(result.therapist, fallback) };
        } catch (err) {
          if (err instanceof HttpError && (err.status === 401 || err.backendCode === "INVALID_CREDENTIALS")) {
            return { ok: false, error: "invalid_credentials" };
          }
          throw err;
        }
      },

      loginGoogle: async (input) => {
        try {
          const result = await request<BackendLoginResultDto>("/auth/google", {
            method: "POST",
            body: {
              googleId: input.googleId,
              email: input.email.trim(),
              name: input.name.trim(),
              surname: input.surname.trim(),
            },
            skipAuthHeader: true,
          });
          if (!result.ok || !result.therapist) {
            return { ok: false, error: "invalid_credentials" };
          }
          if (result.token) {
            writeSessionCookie(result.token);
          }
          const fallback = getFallbackTherapistProfile();
          return { ok: true, therapist: mapTherapistProfile(result.therapist, fallback) };
        } catch (err) {
          if (err instanceof HttpError && (err.status === 401 || err.backendCode === "INVALID_CREDENTIALS")) {
            return { ok: false, error: "invalid_credentials" };
          }
          throw err;
        }
      },

      logout: async () => {
        try {
          await request<void>("/auth/logout", { method: "POST" });
        } catch {
          /* Backend /auth/logout requires ROLE_THERAPIST, so expired sessions return 401; cookie still must be cleared. */
        } finally {
          clearSessionCookie();
        }
      },

      me: async () => {
        try {
          const profile = await request<BackendTherapistProfileDto>("/auth/me");
          const fallback = getFallbackTherapistProfile();
          return mapTherapistProfile(profile, fallback);
        } catch (err) {
          if (err instanceof HttpError && err.status === 401) {
            return null;
          }
          throw err;
        }
      },

      updateProfile: async (input) => {
        const fallbackPatch: Partial<Therapist> = {
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          title: input.title?.trim() || "",
          center: input.center !== undefined ? input.center.trim() : "",
        };
        saveFallbackTherapistProfile(fallbackPatch);

        try {
          const profile = await request<BackendTherapistProfileDto>("/auth/me");
          return mapTherapistProfile(profile, fallbackPatch);
        } catch {
          const fallback = getFallbackTherapistProfile();
          const displayTitle = fallbackPatch.title && fallbackPatch.title.toLowerCase() !== "brak" ? fallbackPatch.title : "";
          const displayFirst = fallbackPatch.firstName && fallbackPatch.firstName.toLowerCase() !== "brak" ? fallbackPatch.firstName : "";
          const displayLast = fallbackPatch.lastName && fallbackPatch.lastName.toLowerCase() !== "brak" ? fallbackPatch.lastName : "";
          const nameParts = [displayTitle, displayFirst, displayLast]
            .filter(Boolean)
            .join(" ")
            .trim();
          return {
            id: "me",
            name: nameParts || "Terapeuta",
            center: fallbackPatch.center ?? "",
            email: fallback?.email ?? "",
            ...fallbackPatch,
          };
        }
      },

      demoCredentials: () => null,
    },

    patients: {
      list: async () => {
        const at = now();
        const today = localDate(at);
        const [patientDtos, visits] = await Promise.all([
          request<BackendPatientSummaryDto[]>("/patients"),
          fetchVisitsInRange(addDays(today, -30), addDays(today, 90)),
        ]);

        const visitsByPatient = new Map<string, BackendCalendarVisitDto[]>();
        for (const v of visits) {
          const list = visitsByPatient.get(v.patientId);
          if (list) list.push(v);
          else visitsByPatient.set(v.patientId, [v]);
        }

        const summaries = patientDtos.map((dto) => {
          const patientVisits = visitsByPatient.get(dto.id) ?? [];
          const schedule = deriveScheduleRule(patientVisits, at, getFallbackSchedule(dto.id));
          const patient = mapPatientFromDto(dto, schedule, at);
          return summarizeBackendPatient(patient, patientVisits, at);
        });

        return orderPatientSummaries(summaries);
      },

      get: async (patientId) => {
        const at = now();
        const today = localDate(at);
        const visitsPromise = fetchVisitsInRange(addDays(today, -30), addDays(today, 90));

        let patientDto: BackendPatientResponseDto | null;
        try {
          patientDto = await request<BackendPatientResponseDto>(`/patients/${encodeURIComponent(patientId)}`);
        } catch (err) {
          void visitsPromise.catch(() => undefined);
          if (err instanceof HttpError && err.status === 404) {
            return null;
          }
          throw err;
        }

        const visits = await visitsPromise;
        const patientVisits = visits.filter((v) => v.patientId === patientId);
        const schedule = deriveScheduleRule(patientVisits, at, getFallbackSchedule(patientId));
        const patient = mapPatientFromDto(patientDto, schedule, at);
        return summarizeBackendPatient(patient, patientVisits, at);
      },

      getDraft: async () => {
        if (inFlightDraft) return inFlightDraft;
        inFlightDraft = (async () => {
          const at = now();
          const toDraft = (dto: BackendPatientDraftDto): PatientDraft => {
            const code = mapPairingDtoToCode(dto);
            if (!code) {
              throw new ApiError("network", "Nie udało się wygenerować kodu połączenia.");
            }
            return {
              id: dto.patientId,
              alias: "",
              code,
              defaults: defaultNewPatientDefaults(at),
            };
          };

          const existingId = getActiveHttpDraftId();
          if (existingId && UUID_RE.test(existingId)) {
            try {
              const [patient, pairing] = await Promise.all([
                request<BackendPatientResponseDto>(`/patients/${encodeURIComponent(existingId)}`),
                request<BackendPatientDraftDto>(`/patients/${encodeURIComponent(existingId)}/pairing`),
              ]);
              if (patient.status === "PENDING") {
                const existingCode = mapPairingDtoToCode(pairing);
                if (existingCode && new Date(existingCode.expiresAt).getTime() > at.getTime()) {
                  return toDraft(pairing);
                }
                const regenerated = await request<BackendPatientDraftDto>(
                  `/patients/${encodeURIComponent(existingId)}/pairing`,
                  { method: "POST" },
                );
                return toDraft(regenerated);
              }
            } catch {
              clearActiveHttpDraftId();
            }
          }

          const created = await request<BackendPatientDraftDto>("/patients/draft", { method: "POST" });
          saveActiveHttpDraftId(created.patientId);
          return toDraft(created);
        })();

        try {
          return await inFlightDraft;
        } finally {
          inFlightDraft = null;
        }
      },

      create: async (input) => {
        const at = now();
        const normalizedSchedule = validateNewPatientInput(input);
        const alias = input.alias.trim();

        let seriesPlan: {
          firstSessionDate: string;
          intervalWeeks: number;
          numberOfSessions: number;
          durationMinutes: number;
        } | null = null;

        if (normalizedSchedule) {
          const firstSessionDate = findFirstSessionDate(input.therapyStartDate, normalizedSchedule.weekday);
          const intervalWeeks = normalizedSchedule.frequency === "biweekly" ? 2 : 1;
          const numberOfSessions = 12;
          const startTime = parseTime(normalizedSchedule.time);
          if (!startTime) {
            throw new ApiError("validation", "time");
          }
          const endTime = fromMinutes(toMinutes(startTime) + normalizedSchedule.lengthMinutes);
          const rangeEnd = addDays(firstSessionDate, (numberOfSessions - 1) * intervalWeeks * 7);

          const existingVisits = await fetchVisitsInRange(firstSessionDate, rangeEnd);
          const conflict = findSeriesConflict(existingVisits, {
            startDate: firstSessionDate,
            intervalWeeks,
            numberOfSessions,
            startTime,
            endTime,
            durationMinutes: normalizedSchedule.lengthMinutes,
          });
          if (conflict) {
            throw new ApiError("conflict", conflict);
          }

          seriesPlan = {
            firstSessionDate,
            intervalWeeks,
            numberOfSessions,
            durationMinutes: normalizedSchedule.lengthMinutes,
          };
        }

        const draftId = UUID_RE.test(input.draftId) ? input.draftId : undefined;
        const createdDraft = await request<BackendPatientDraftDto>("/patients", {
          method: "POST",
          body: {
            ...(draftId ? { draftId } : {}),
            alias,
            therapyStartDate: input.therapyStartDate,
          },
        });

        if (normalizedSchedule && seriesPlan) {
          saveFallbackSchedule(createdDraft.patientId, normalizedSchedule);
          await request<BackendCalendarVisitDto[]>("/visits/series", {
            method: "POST",
            body: {
              patientId: createdDraft.patientId,
              startDate: seriesPlan.firstSessionDate,
              startTime: normalizedSchedule.time,
              durationMinutes: seriesPlan.durationMinutes,
              intervalWeeks: seriesPlan.intervalWeeks,
              numberOfSessions: seriesPlan.numberOfSessions,
            },
          });
        }

        clearActiveHttpDraftId();
        clearFallbackDraft();

        const createdPatient = await request<BackendPatientResponseDto>(
          `/patients/${encodeURIComponent(createdDraft.patientId)}`,
        );
        return mapPatientFromDto(createdPatient, normalizedSchedule, at);
      },

      endTherapy: async (patientId) => {
        await request<BackendPatientResponseDto>(`/patients/${encodeURIComponent(patientId)}/end`, {
          method: "POST",
        });
      },

      delete: async (patientId) => {
        await request<void>(`/patients/${encodeURIComponent(patientId)}`, {
          method: "DELETE",
        });
        removeFallbackSchedule(patientId);
      },
    },

    pairing: {
      get: async (patientId) => {
        const dto = await request<BackendPatientDraftDto>(`/patients/${encodeURIComponent(patientId)}/pairing`);
        return mapPairingDtoToCode(dto);
      },

      regenerate: async (patientId) => {
        const patient = await request<BackendPatientResponseDto>(`/patients/${encodeURIComponent(patientId)}`);
        if (patient.status !== "PENDING") {
          throw new ApiError("conflict", "patient already linked");
        }
        const dto = await request<BackendPatientDraftDto>(`/patients/${encodeURIComponent(patientId)}/pairing`, {
          method: "POST",
        });
        const code = mapPairingDtoToCode(dto);
        if (!code) {
          throw new ApiError("network", "Nie udało się wygenerować kodu połączenia.");
        }
        return code;
      },
    },

    config: {
      get: async (patientId) => {
        const encodedId = encodeURIComponent(patientId);
        const [general, notes] = await Promise.all([
          request<BackendGeneralConfigDto>(`/patients/${encodedId}/config`),
          request<BackendNoteSectionDto[]>(`/patients/${encodedId}/config/notes`),
        ]);
        return mapPatientConfig(general, notes);
      },

      save: async (patientId, input) => {
        validatePatientConfigInput(input);
        const encodedId = encodeURIComponent(patientId);

        await request<BackendGeneralConfigDto>(`/patients/${encodedId}/config`, {
          method: "PUT",
          body: toUpdateGeneralConfigDto(input),
        });

        const savedNotes = await request<BackendNoteSectionDto[]>(`/patients/${encodedId}/config/notes`, {
          method: "PUT",
          body: toNoteSectionDtos(input),
        });

        const generalAfter = await request<BackendGeneralConfigDto>(`/patients/${encodedId}/config`);
        return mapPatientConfig(generalAfter, savedNotes);
      },

      saveWidgets: async (patientId, widgets) => {
        const encodedId = encodeURIComponent(patientId);
        const [savedGeneral, notes] = await Promise.all([
          request<BackendGeneralConfigDto>(`/patients/${encodedId}/config`, {
            method: "PUT",
            body: toUpdateWidgetsDto(widgets),
          }),
          request<BackendNoteSectionDto[]>(`/patients/${encodedId}/config/notes`),
        ]);
        return mapPatientConfig(savedGeneral, notes);
      },

      saveNoteSections: async (patientId, noteSections) => {
        validateNoteSectionsInput(noteSections);
        const encodedId = encodeURIComponent(patientId);
        const savedNotes = await request<BackendNoteSectionDto[]>(`/patients/${encodedId}/config/notes`, {
          method: "PUT",
          body: toNoteSectionDtosFromList(noteSections),
        });
        const general = await request<BackendGeneralConfigDto>(`/patients/${encodedId}/config`);
        return mapPatientConfig(general, savedNotes);
      },

      getEmotions: async (patientId) => {
        const encodedId = encodeURIComponent(patientId);
        const dtos = await request<BackendPatientEmotionDto[]>(`/patients/${encodedId}/config/emotions`);
        return (dtos ?? []).map(mapEmotionDto);
      },

      saveEmotions: async (patientId, emotions) => {
        const encodedId = encodeURIComponent(patientId);
        const dtos = await request<BackendPatientEmotionDto[]>(`/patients/${encodedId}/config/emotions`, {
          method: "PUT",
          body: emotions.map(toEmotionDto),
        });
        return (dtos ?? []).map(mapEmotionDto);
      },
    },

    sessions: {
      upcoming: async (patientId, limit) => {
        const at = now();
        const today = localDate(at);
        const [patient, visits] = await Promise.all([
          request<BackendPatientResponseDto>(`/patients/${encodeURIComponent(patientId)}`),
          fetchVisitsInRange(today, addDays(today, 180)),
        ]);

        if (patient.status === "ENDED") {
          return [];
        }

        return visits
          .filter((v) => v.patientId === patientId && v.status !== "CANCELLED" && localDate(v.startsAt) >= today)
          .map(mapVisitDtoToSession)
          .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
          .slice(0, Math.max(0, limit));
      },

      getView: async (patientId) => {
        const at = now();
        const { summary, window } = await fetchPatientContext(patientId, at);

        if (!summary.sessionUnlocked || !summary.sessionToday) {
          return { state: "locked", nextSession: summary.nextSession };
        }

        const encodedId = encodeURIComponent(patientId);
        const [{ totalAnalytics, perDayList }, progressDto, orderedIds] = await Promise.all([
          fetchStressBundle(patientId, window.from, window.to),
          request<BackendWeeklyTaskProgressDto>(
            `/patients/${encodedId}/tasks/progress?from=${window.from}&to=${window.to}`,
          ),
          fetchOrderedActiveTaskIds(patientId, at),
        ]);

        return {
          state: "unlocked",
          session: summary.sessionToday,
          window,
          summary: buildWeekSummary(totalAnalytics, perDayList, progressDto, orderedIds),
          sharedNote: getFallbackSharedNote(patientId, summary.sessionToday.id, at),
        };
      },

      recordViewOpened: async (_patientId, sessionId) => {
        recordFallbackViewOpened(sessionId, now());
      },
    },

    stress: {
      getView: async (patientId) => {
        const at = now();
        const { window } = await fetchPatientContext(patientId, at);
        const { totalAnalytics, perDayList } = await fetchStressBundle(patientId, window.from, window.to);
        return {
          window,
          summary: buildWeekSummary(totalAnalytics, perDayList),
        };
      },
    },

    homework: {
      list: async (patientId) => {
        const at = now();
        const dtos = await request<BackendTaskDefinitionDto[]>(
          `/patients/${encodeURIComponent(patientId)}/config/tasks`,
        );
        return orderHomeworkTasks(dtos.map((dto) => mapTaskDefinitionDto(dto, at)));
      },

      create: async (patientId, input) => {
        const at = now();
        const today = localDate(at);
        const visits = await fetchVisitsInRange(addDays(today, -90), today);
        const patientSessions = visits
          .filter((v) => v.patientId === patientId && v.status !== "CANCELLED")
          .map(mapVisitDtoToSession);

        const agreedOn = latestSessionDateFromSessions(patientSessions, at) ?? today;
        const created = await request<BackendTaskDefinitionDto>(
          `/patients/${encodeURIComponent(patientId)}/config/tasks`,
          {
            method: "POST",
            body: toCreateTaskDto(input, agreedOn),
          },
        );
        return mapTaskDefinitionDto(created, at);
      },

      update: async (patientId, taskId, input) => {
        const at = now();
        const updated = await request<BackendTaskDefinitionDto>(
          `/patients/${encodeURIComponent(patientId)}/config/tasks/${encodeURIComponent(taskId)}`,
          {
            method: "PUT",
            body: toUpdateTaskDto(input),
          },
        );
        return mapTaskDefinitionDto(updated, at);
      },

      restore: async (patientId, taskId) => {
        const at = now();
        const restored = await request<BackendTaskDefinitionDto>(
          `/patients/${encodeURIComponent(patientId)}/config/tasks/${encodeURIComponent(taskId)}/archive?active=true`,
          { method: "PATCH" },
        );
        return mapTaskDefinitionDto(restored, at);
      },

      getProgress: async (patientId) => {
        const at = now();
        const { window } = await fetchPatientContext(patientId, at);
        const encodedId = encodeURIComponent(patientId);
        const [progressDto, orderedIds] = await Promise.all([
          request<BackendWeeklyTaskProgressDto>(
            `/patients/${encodedId}/tasks/progress?from=${window.from}&to=${window.to}`,
          ),
          fetchOrderedActiveTaskIds(patientId, at),
        ]);

        const rank = new Map(orderedIds.map((id, i) => [id, i]));
        const sortedProgress: BackendWeeklyTaskProgressDto = {
          ...progressDto,
          items: [...(progressDto.items ?? [])].sort(
            (a, b) => (rank.get(a.taskId) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.taskId) ?? Number.MAX_SAFE_INTEGER),
          ),
        };
        return mapTaskProgressDto(sortedProgress);
      },
    },

    visits: {
      list: async (monthOrDate) => {
        const { rangeStart, rangeEnd } = getMonthVisitRange(monthOrDate, now());
        const dtos = await fetchVisitsInRange(rangeStart, rangeEnd);

        return dtos
          .filter((v) => v.status !== "CANCELLED")
          .map(mapVisitDtoToCalendarVisit)
          .sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return toMinutes(a.startTime) - toMinutes(b.startTime);
          });
      },

      create: async (input) => {
        if (!DATE_RE.test(input.date)) {
          throw new ApiError("validation", "date");
        }
        const timeValidation = validateVisitTimes(input.startTime, input.endTime);
        if (!timeValidation.valid) {
          throw new ApiError("validation", timeValidation.error ?? "Invalid visit times");
        }

        const durationMinutes = toMinutes(input.endTime) - toMinutes(input.startTime);
        const repeatWeeks =
          input.repeatEveryWeeks && input.repeatEveryWeeks >= 1 && input.repeatEveryWeeks <= 4
            ? input.repeatEveryWeeks
            : 0;

        if (repeatWeeks > 0) {
          const numberOfSessions = 12;
          const rangeEnd = addDays(input.date, (numberOfSessions - 1) * repeatWeeks * 7);
          const existing = await fetchVisitsInRange(input.date, rangeEnd);
          const conflict = findSeriesConflict(existing, {
            startDate: input.date,
            intervalWeeks: repeatWeeks,
            numberOfSessions,
            startTime: input.startTime,
            endTime: input.endTime,
            durationMinutes,
          });
          if (conflict) {
            throw new ApiError("conflict", conflict);
          }

          const createdSeries = await request<BackendCalendarVisitDto[]>("/visits/series", {
            method: "POST",
            body: {
              patientId: input.patientId,
              startDate: input.date,
              startTime: formatTime(input.startTime),
              durationMinutes,
              intervalWeeks: repeatWeeks,
              numberOfSessions,
            },
          });

          if (!createdSeries || createdSeries.length === 0) {
            throw new ApiError("network", "Serwer nie zwrócił utworzonych wizyt.");
          }
          return mapVisitDtoToCalendarVisit(createdSeries[0]);
        }

        const existing = await fetchVisitsInRange(input.date, input.date);
        const conflict = findSingleVisitConflict(existing, {
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
        });
        if (conflict) {
          throw new ApiError("conflict", conflict);
        }

        const startsAt = toISO(zoned(input.date, formatTime(input.startTime)));
        const created = await request<BackendCalendarVisitDto>("/visits", {
          method: "POST",
          body: {
            patientId: input.patientId,
            startsAt,
            durationMinutes,
          },
        });
        return mapVisitDtoToCalendarVisit(created);
      },

      update: async (visitId, input) => {
        if (input.date && !DATE_RE.test(input.date)) {
          throw new ApiError("validation", "date");
        }
        const timeValidation = validateVisitTimes(input.startTime, input.endTime);
        if (!timeValidation.valid) {
          throw new ApiError("validation", timeValidation.error ?? "Invalid visit times");
        }

        let targetDate = input.date;
        if (!targetDate) {
          const today = localDate(now());
          const allVisits = await fetchVisitsInRange(addDays(today, -180), addDays(today, 365));
          const found = allVisits.find((v) => v.id === visitId);
          if (!found) {
            throw new ApiError("not_found", `visit ${visitId}`);
          }
          targetDate = localDate(found.startsAt);
        }

        const existingOnDay = await fetchVisitsInRange(targetDate, targetDate);
        const conflict = findSingleVisitConflict(existingOnDay, {
          date: targetDate,
          startTime: input.startTime,
          endTime: input.endTime,
          ignoredVisitId: visitId,
        });
        if (conflict) {
          throw new ApiError("conflict", conflict);
        }

        const durationMinutes = toMinutes(input.endTime) - toMinutes(input.startTime);
        const startsAt = toISO(zoned(targetDate, formatTime(input.startTime)));

        const updated = await request<BackendCalendarVisitDto>(`/visits/${encodeURIComponent(visitId)}`, {
          method: "PUT",
          body: {
            startsAt,
            durationMinutes,
          },
        });
        return mapVisitDtoToCalendarVisit(updated);
      },

      delete: async (visitId) => {
        await request<BackendCalendarVisitDto>(`/visits/${encodeURIComponent(visitId)}`, {
          method: "DELETE",
        });
      },

      deleteSeries: async (seriesId) => {
        await request<void>(`/visits/series/${encodeURIComponent(seriesId)}`, {
          method: "DELETE",
        });
      },
    },
  };
}
