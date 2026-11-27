"use client";

import { Button } from "@/components/ds";
import { PatientStatsContent, Pill, ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import type { CalendarVisit } from "@/lib/api/types";
import { dayRange, formatStressLead } from "@/lib/format";
import { useApi } from "@/lib/hooks/useApi";
import { formatTime } from "@/lib/timeOfDay";

export function PatientWeekSummary({ visit }: { visit: CalendarVisit }) {
  const { data, error, loading, reload } = useApi(
    async () => {
      const [patient, stress, progress] = await Promise.all([
        api.patients.get(visit.patientId),
        api.stress.getView(visit.patientId),
        api.homework.getProgress(visit.patientId),
      ]);
      return { patient, stress, progress };
    },
    [visit.patientId],
    { pollMs: 15000, revalidateOnFocus: true },
  );

  if (loading && !data) {
    return (
      <section className="t-card" style={{ width: "100%", minWidth: 0 }}>
        <ScreenLoading />
      </section>
    );
  }
  if (error || !data) {
    return (
      <section className="t-card" style={{ width: "100%", minWidth: 0 }}>
        <ScreenError onRetry={reload} />
      </section>
    );
  }

  const { patient, stress, progress } = data;
  const status = patient?.patient.status;
  const patientHref =
    status === "pending" ? `/patients/${visit.patientId}/connection` : `/patients/${visit.patientId}`;

  return (
    <section
      aria-label={`Podsumowanie pacjenta ${visit.patientAlias}`}
      style={{
        width: "100%",
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <div
        className="t-card"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            <h2 className="headline" style={{ margin: 0 }}>
              {visit.patientAlias}
            </h2>
            <Pill tone="primary" icon="schedule" padding="4px 12px">
              {formatTime(visit.startTime)}–{formatTime(visit.endTime)}
            </Pill>
            <Pill tone="muted" icon="calendar_today" padding="4px 12px">
              Zeszły tydzień: {dayRange(stress.window.from, stress.window.to)}
            </Pill>
          </div>
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {formatStressLead(stress.summary.moments)}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {status !== "ended" ? (
            <Button variant="tonal" size="small" icon="person" href={patientHref}>
              Karta pacjenta
            </Button>
          ) : null}
          {patient?.sessionUnlocked ? (
            <Button variant="filled" size="small" icon="lock_open" href={`/patients/${visit.patientId}/session`}>
              Widok sesji
            </Button>
          ) : null}
        </div>
      </div>

      <PatientStatsContent stress={stress} progress={progress} stretchGrid />
    </section>
  );
}
