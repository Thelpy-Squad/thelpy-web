"use client";

import { DayBarChart, StatCard, TimeHeatmap } from "@/components/ds";
import { PatientHeader, Pill, ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import {
  DAY_LABELS,
  HEATMAP_LABEL,
  dayRange,
  formatDayChartLabel,
  formatStressLead,
  toDayBars,
  toHeatRows,
  toStressStatCards,
} from "@/lib/format";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";

export function StressMomentsScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const { data: view, error, loading, reload } = useApi(() => api.stress.getView(id), [id], {
    pollMs: 30000,
    revalidateOnFocus: true,
  });

  if (loading && !view) return <ScreenLoading />;
  if (error || !view) return <ScreenError onRetry={reload} />;

  const { summary, window } = view;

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
      <PatientHeader
        tab="stress-moments"
        right={
          <Pill tone="muted" icon="calendar_today" padding="6px 12px">
            Tydzień {dayRange(window.from, window.to)}
          </Pill>
        }
      />

      <p className="title" style={{ margin: 0, fontWeight: 500 }}>
        {formatStressLead(summary.moments)}
      </p>

      <section className="t-grid" aria-label="Podsumowanie momentów stresu">
        {toStressStatCards(summary).map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <section className="t-grid" aria-label="Wykresy">
        <div className="t-card" style={{ flexBasis: "380px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2 className="title-sm" style={{ margin: 0 }}>
            Momenty w dniach tygodnia
          </h2>
          <DayBarChart days={toDayBars(summary)} label={formatDayChartLabel(window)} />
        </div>
        <div className="t-card" style={{ flexBasis: "380px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2 className="title-sm" style={{ margin: 0 }}>
            Pora dnia
          </h2>
          <TimeHeatmap rows={toHeatRows(summary)} days={DAY_LABELS} label={HEATMAP_LABEL} />
        </div>
      </section>
    </main>
  );
}
