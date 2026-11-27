"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button, Icon } from "@/components/ds";
import {
  Dialog,
  PatientHeader,
  PatientStatsContent,
  Pill,
  ScreenError,
  ScreenLoading,
  useSnackbar,
} from "@/components/panel";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api/errors";
import type { CalendarVisit, ISODate } from "@/lib/api/types";
import { now } from "@/lib/clock";
import { dayRange, formatStressLead } from "@/lib/format";
import { relativeDay } from "@/lib/format/dates";
import {
  WEEKDAY_NOMINATIVE,
  WEEKDAY_PLURAL,
  capitalize,
  dayMonth,
  wdIndex,
} from "@/lib/format/polish";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { addDays, daysBetween, localDate } from "@/lib/time";
import { formatTime, fromMinutes, parseTime, toMinutes, validateVisitTimes } from "@/lib/timeOfDay";

function formatIntervalLabel(weeks: number): string {
  if (weeks <= 1) return "co tydzień";
  if (weeks === 2) return "co 2 tygodnie";
  if (weeks === 3) return "co 3 tygodnie";
  return `co ${weeks} tygodnie`;
}

function formatVisitDayLabel(date: ISODate, at: Date): string {
  const rel = relativeDay(date, at);
  const base = `${capitalize(WEEKDAY_NOMINATIVE[wdIndex(date)])}, ${dayMonth(date)}`;
  if (rel === "today") return `Dzisiaj · ${base}`;
  if (rel === "tomorrow") return `Jutro · ${base}`;
  return base;
}

export function PatientOverviewScreen() {
  const { patient, reload: reloadPatient } = usePatient();
  const { show } = useSnackbar();
  const id = patient.patient.id;
  const alias = patient.patient.alias;

  const at = useMemo(() => now(), []);
  const today = useMemo(() => localDate(at), [at]);

  const { data, error, loading, reload } = useApi(async () => {
    const m0 = today.slice(0, 7);
    const m1 = addDays(`${m0}-01`, 35).slice(0, 7);
    const [stress, progress, v0, v1] = await Promise.all([
      api.stress.getView(id),
      api.homework.getProgress(id),
      api.visits.list(m0),
      api.visits.list(m1),
    ]);
    const byId = new Map<string, CalendarVisit>();
    for (const v of [...v0, ...v1]) {
      if (v.patientId === id) byId.set(v.id, v);
    }
    const patientVisits = [...byId.values()].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return toMinutes(a.startTime) - toMinutes(b.startTime);
    });
    return { stress, progress, patientVisits };
  }, [id, today], { pollMs: 15000, revalidateOnFocus: true });

  const [cancelTarget, setCancelTarget] = useState<CalendarVisit | null>(null);
  const [cancelSeriesTarget, setCancelSeriesTarget] = useState<string | null>(null);
  const [cancellingMode, setCancellingMode] = useState<"single" | "series" | null>(null);

  const [seriesDate, setSeriesDate] = useState<ISODate>(today);
  const [seriesStart, setSeriesStart] = useState("10:00");
  const [seriesEnd, setSeriesEnd] = useState("10:50");
  const [repeatWeeks, setRepeatWeeks] = useState(1);
  const [creatingSeries, setCreatingSeries] = useState(false);
  const [seriesError, setSeriesError] = useState<string | null>(null);

  if (loading && !data) return <ScreenLoading />;
  if (error || !data) return <ScreenError onRetry={reload} />;

  const { stress, progress, patientVisits } = data;
  const upcomingVisits = patientVisits.filter((v) => v.date >= today);
  const nextVisit = upcomingVisits[0] ?? null;

  const firstSeriesVisit = upcomingVisits.find((v) => Boolean(v.seriesId)) ?? null;
  const recurringInfo = (() => {
    if (!firstSeriesVisit?.seriesId) return null;
    const sameSeries = upcomingVisits.filter((v) => v.seriesId === firstSeriesVisit.seriesId);
    let weeks = patient.patient.schedule?.frequency === "biweekly" ? 2 : 1;
    if (sameSeries.length >= 2) {
      const gap = daysBetween(sameSeries[0].date, sameSeries[1].date);
      if (gap >= 7) weeks = Math.max(1, Math.round(gap / 7));
    }
    const wd = wdIndex(firstSeriesVisit.date);
    return {
      seriesId: firstSeriesVisit.seriesId,
      description: `${capitalize(WEEKDAY_PLURAL[wd])}, ${formatTime(firstSeriesVisit.startTime)}–${formatTime(firstSeriesVisit.endTime)} · ${formatIntervalLabel(weeks)}`,
      nextOccurrence: firstSeriesVisit,
    };
  })();

  function handleStartTimeChange(nextStart: string) {
    setSeriesStart(nextStart);
    const parsed = parseTime(nextStart);
    if (parsed) {
      setSeriesEnd(formatTime(fromMinutes(toMinutes(parsed) + 50)));
    }
  }

  async function confirmCancelSingle(visit: CalendarVisit) {
    setCancellingMode("single");
    try {
      await api.visits.delete(visit.id);
      setCancelTarget(null);
      reload();
      reloadPatient();
      show("Zapisano zmiany");
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setCancellingMode(null);
    }
  }

  async function confirmCancelSeries(seriesId: string) {
    setCancellingMode("series");
    try {
      await api.visits.deleteSeries(seriesId);
      setCancelTarget(null);
      setCancelSeriesTarget(null);
      reload();
      reloadPatient();
      show("Zapisano zmiany");
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setCancellingMode(null);
    }
  }

  async function handleCreateRecurring(e: FormEvent) {
    e.preventDefault();
    setSeriesError(null);

    if (!seriesDate) {
      setSeriesError("Wybierz datę pierwszej wizyty.");
      return;
    }
    const parsedStart = parseTime(seriesStart);
    const parsedEnd = parseTime(seriesEnd);
    if (!parsedStart || !parsedEnd) {
      setSeriesError("Wpisz godzinę początku i końca w formacie GG:MM.");
      return;
    }
    const validation = validateVisitTimes(parsedStart, parsedEnd);
    if (!validation.valid) {
      setSeriesError(validation.error ?? "Nieprawidłowy zakres godzin.");
      return;
    }

    setCreatingSeries(true);
    try {
      await api.visits.create({
        patientId: id,
        date: seriesDate,
        startTime: parsedStart,
        endTime: parsedEnd,
        repeatEveryWeeks: repeatWeeks,
      });
      reload();
      reloadPatient();
      show("Zapisano zmiany");
    } catch (err) {
      if (err instanceof ApiError && err.message) {
        setSeriesError(err.message);
      } else if (err instanceof Error && err.message) {
        setSeriesError(err.message);
      } else {
        setSeriesError("Nie udało się ustawić wizyt cyklicznych. Spróbuj ponownie.");
      }
    } finally {
      setCreatingSeries(false);
    }
  }

  return (
    <main
      style={{
        flex: "999 1 560px",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "24px 40px 40px",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
      }}
    >
      <PatientHeader tab="overview" />

      <section className="t-grid" aria-label="Wizyty i harmonogram" style={{ alignItems: "stretch" }}>
        <article
          className="t-card"
          style={{
            flexBasis: "320px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <h2 className="title-sm" style={{ margin: 0 }}>
                Najbliższa wizyta
              </h2>
              {nextVisit ? (
                <Pill tone={nextVisit.date === today ? "primary" : "muted"} icon="event" padding="4px 12px">
                  {nextVisit.seriesId ? "Cykliczna" : "Pojedyncza"}
                </Pill>
              ) : (
                <Pill tone="muted" icon="event_busy" padding="4px 12px">
                  Brak
                </Pill>
              )}
            </div>

            {nextVisit ? (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <p className="headline" style={{ margin: 0 }}>
                    {formatVisitDayLabel(nextVisit.date, at)}
                  </p>
                  <p className="body" style={{ margin: 0, color: "var(--primary)", fontWeight: 600 }}>
                    {formatTime(nextVisit.startTime)}–{formatTime(nextVisit.endTime)}
                  </p>
                </div>
                <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {nextVisit.date === today
                    ? "Wizyta odbywa się dzisiaj. Widok sesji jest odblokowany."
                    : "Odwołanie usunie ten termin z kalendarza wizyt."}
                </p>
              </>
            ) : (
              <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                Pacjent nie ma obecnie zaplanowanej żadnej nadchodzącej wizyty.
              </p>
            )}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {nextVisit ? (
              <Button
                variant="destructive"
                size="small"
                icon="event_busy"
                onClick={() => setCancelTarget(nextVisit)}
              >
                Odwołaj wizytę
              </Button>
            ) : (
              <Button variant="tonal" size="small" icon="calendar_month" href="/calendar">
                Przejdź do kalendarza
              </Button>
            )}
          </div>
        </article>

        <article
          className="t-card"
          style={{
            flexBasis: "360px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <h2 className="title-sm" style={{ margin: 0 }}>
                Wizyty cykliczne
              </h2>
              {recurringInfo ? (
                <Pill tone="primary" icon="repeat" padding="4px 12px">
                  Umówione
                </Pill>
              ) : (
                <Pill tone="muted" icon="event_busy" padding="4px 12px">
                  Nieustawione
                </Pill>
              )}
            </div>

            {recurringInfo ? (
              <>
                <p className="title" style={{ margin: 0 }}>
                  {recurringInfo.description}
                </p>
                <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Kolejny termin z serii: {dayMonth(recurringInfo.nextOccurrence.date)} o{" "}
                  {formatTime(recurringInfo.nextOccurrence.startTime)}.
                </p>
              </>
            ) : (
              <form
                onSubmit={handleCreateRecurring}
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Pacjent nie ma umówionych wizyt cyklicznych. Możesz ustawić stałą serię poniżej:
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px" }}>
                  <label className="th-field">
                    <span className="caption" style={{ color: "var(--text-secondary)" }}>
                      Pierwsza wizyta
                    </span>
                    <input
                      type="date"
                      className="th-input"
                      value={seriesDate}
                      min={today}
                      onChange={(e) => setSeriesDate(e.target.value)}
                      required
                      style={{ height: "42px", padding: "6px 10px", fontSize: "14px" }}
                    />
                  </label>

                  <label className="th-field">
                    <span className="caption" style={{ color: "var(--text-secondary)" }}>
                      Powtarzanie
                    </span>
                    <select
                      className="th-input"
                      value={repeatWeeks}
                      onChange={(e) => setRepeatWeeks(Number(e.target.value))}
                      style={{ height: "42px", minHeight: "42px", padding: "6px 10px", fontSize: "14px" }}
                    >
                      <option value={1}>Co tydzień</option>
                      <option value={2}>Co 2 tygodnie</option>
                      <option value={3}>Co 3 tygodnie</option>
                      <option value={4}>Co 4 tygodnie</option>
                    </select>
                  </label>

                  <label className="th-field">
                    <span className="caption" style={{ color: "var(--text-secondary)" }}>
                      Od
                    </span>
                    <input
                      type="time"
                      className="th-input"
                      value={seriesStart}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                      required
                      min="06:00"
                      max="22:00"
                      step="300"
                      style={{ height: "42px", padding: "6px 10px", fontSize: "14px" }}
                    />
                  </label>

                  <label className="th-field">
                    <span className="caption" style={{ color: "var(--text-secondary)" }}>
                      Do
                    </span>
                    <input
                      type="time"
                      className="th-input"
                      value={seriesEnd}
                      onChange={(e) => setSeriesEnd(e.target.value)}
                      required
                      min={seriesStart || "06:00"}
                      max="23:00"
                      step="300"
                      style={{ height: "42px", padding: "6px 10px", fontSize: "14px" }}
                    />
                  </label>
                </div>

                {seriesError ? (
                  <p className="caption" style={{ color: "var(--error)", margin: 0 }}>
                    {seriesError}
                  </p>
                ) : null}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Button variant="filled" size="small" icon="repeat" type="submit" loading={creatingSeries}>
                    Ustaw wizyty cykliczne
                  </Button>
                </div>
              </form>
            )}
          </div>

          {recurringInfo ? (
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <Button
                variant="text"
                size="small"
                icon="delete"
                onClick={() => setCancelSeriesTarget(recurringInfo.seriesId)}
              >
                Usuń serię wizyt
              </Button>
            </div>
          ) : null}
        </article>
      </section>

      <section aria-labelledby="h-patient-stats" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <h2 id="h-patient-stats" className="title" style={{ margin: 0 }}>
              Statystyki z zeszłego tygodnia
            </h2>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              {formatStressLead(stress.summary.moments)}
            </p>
          </div>
          <Pill tone="muted" icon="calendar_today" padding="6px 12px">
            Tydzień {dayRange(stress.window.from, stress.window.to)}
          </Pill>
        </div>

        <PatientStatsContent stress={stress} progress={progress} />
      </section>

      {cancelTarget ? (
        <Dialog
          labelledBy="d-cancel-visit-title"
          describedBy="d-cancel-visit-desc"
          onClose={() => {
            if (!cancellingMode) setCancelTarget(null);
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <h2 id="d-cancel-visit-title" className="headline" style={{ margin: 0 }}>
              Odwołać wizytę z {alias}?
            </h2>
            <p id="d-cancel-visit-desc" className="body" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Termin: {dayMonth(cancelTarget.date)}, {formatTime(cancelTarget.startTime)}–
              {formatTime(cancelTarget.endTime)}.
              {cancelTarget.seriesId
                ? " Ta wizyta należy do serii cyklicznej — możesz odwołać tylko ten termin lub całą serię."
                : " Wizyta zostanie usunięta z kalendarza."}
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", justifyContent: "flex-end" }}>
            <Button variant="text" onClick={() => setCancelTarget(null)} disabled={Boolean(cancellingMode)}>
              Anuluj
            </Button>
            {cancelTarget.seriesId ? (
              <Button
                variant="tonal"
                icon="delete_sweep"
                loading={cancellingMode === "series"}
                disabled={Boolean(cancellingMode)}
                onClick={() => confirmCancelSeries(cancelTarget.seriesId!)}
              >
                Odwołaj całą serię
              </Button>
            ) : null}
            <Button
              variant="destructive"
              icon="event_busy"
              loading={cancellingMode === "single"}
              disabled={Boolean(cancellingMode)}
              onClick={() => confirmCancelSingle(cancelTarget)}
            >
              {cancelTarget.seriesId ? "Odwołaj tylko ten termin" : "Odwołaj wizytę"}
            </Button>
          </div>
        </Dialog>
      ) : null}

      {cancelSeriesTarget ? (
        <Dialog
          labelledBy="d-cancel-series-title"
          describedBy="d-cancel-series-desc"
          onClose={() => {
            if (!cancellingMode) setCancelSeriesTarget(null);
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: "var(--surface-muted)",
                color: "var(--error)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flex: "none",
              }}
            >
              <Icon name="delete_sweep" size={20} />
            </span>
            <h2 id="d-cancel-series-title" className="headline" style={{ margin: 0 }}>
              Usunąć wizyty cykliczne?
            </h2>
          </div>
          <p id="d-cancel-series-desc" className="body" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Wszystkie zaplanowane terminy z tej serii dla pacjenta {alias} zostaną usunięte z kalendarza.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", justifyContent: "flex-end" }}>
            <Button variant="text" onClick={() => setCancelSeriesTarget(null)} disabled={Boolean(cancellingMode)}>
              Anuluj
            </Button>
            <Button
              variant="destructive"
              icon="delete"
              loading={cancellingMode === "series"}
              onClick={() => confirmCancelSeries(cancelSeriesTarget)}
            >
              Usuń serię wizyt
            </Button>
          </div>
        </Dialog>
      ) : null}
    </main>
  );
}
