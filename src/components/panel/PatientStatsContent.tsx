"use client";

import { DayBarChart, StatCard } from "@/components/ds";
import type { StressView, TaskProgressRow } from "@/lib/api/types";
import { formatDayChartLabel, toDayBars, toStressStatCards } from "@/lib/format";
import { plural } from "@/lib/format/polish";

export function summarizeTasks(rows: TaskProgressRow[]): { value: string; caption?: string } {
  if (rows.length === 0) {
    return { value: "0 z 0", caption: "Brak aktywnych zadań domowych" };
  }
  let doneTotal = 0;
  let plannedTotal = 0;
  let touched = 0;
  for (const r of rows) {
    const [dStr, pStr] = r.label.split(" z ");
    const d = Number(dStr) || 0;
    const p = Number(pStr) || 0;
    doneTotal += d;
    plannedTotal += p;
    if (d > 0) touched += 1;
  }
  return {
    value: `${doneTotal} z ${plannedTotal}`,
    caption:
      touched === rows.length
        ? `Wszystkie (${rows.length}) zadania choć raz wykonane`
        : `${touched} z ${rows.length} ${rows.length === 1 ? "zadania" : "zadań"} choć raz wykonane`,
  };
}

export interface PatientStatsContentProps {
  stress: StressView;
  progress: TaskProgressRow[];
  stretchGrid?: boolean;
}

export function PatientStatsContent({ stress, progress, stretchGrid = false }: PatientStatsContentProps) {
  const stressCards = toStressStatCards(stress.summary);
  const taskCard = summarizeTasks(progress);

  return (
    <>
      <div className="t-grid" aria-label="Statystyki z zeszłego tygodnia">
        <StatCard {...stressCards[0]} />
        <StatCard label="Zadania domowe" value={taskCard.value} caption={taskCard.caption} />
        <StatCard {...stressCards[1]} />
      </div>

      <div
        className="t-grid"
        style={stretchGrid ? { flex: 1, minHeight: 0, alignItems: "stretch" } : { alignItems: "stretch" }}
      >
        <div className="t-card" style={{ flexBasis: "300px", display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
            <h3 className="title-sm" style={{ margin: 0 }}>
              Zadania domowe
            </h3>
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              {progress.length} {plural(progress.length, "aktywne", "aktywne", "aktywnych")}
            </span>
          </div>
          {progress.length === 0 ? (
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Brak aktywnych zadań domowych w tym okresie.
            </p>
          ) : (
            progress.map((row) => (
              <div key={row.taskId} className="t-trow t-trow--narrow">
                <span className="body-sm" style={{ flex: "1 1 120px", minWidth: 0 }}>
                  {row.title}
                </span>
                <span className="t-prog" aria-hidden="true">
                  <i style={{ width: `${row.percent}%` }} />
                </span>
                <span className="label" style={{ flex: "none", minWidth: "48px", textAlign: "right" }}>
                  {row.label}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="t-card" style={{ flexBasis: "300px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <h3 className="title-sm" style={{ margin: 0 }}>
            Momenty w dniach tygodnia
          </h3>
          <DayBarChart days={toDayBars(stress.summary)} label={formatDayChartLabel(stress.window)} />
        </div>
      </div>
    </>
  );
}
