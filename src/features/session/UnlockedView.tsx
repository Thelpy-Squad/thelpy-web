"use client";

import { useEffect } from "react";
import { DayBarChart, Icon, StatCard, TimeHeatmap } from "@/components/ds";
import { LockCaption, PatientHeader, Pill } from "@/components/panel";
import { api } from "@/lib/api";
import type { SessionView } from "@/lib/api/types";
import {
  DAY_LABELS,
  HEATMAP_LABEL,
  formatDayChartLabel,
  formatSessionLead,
  formatUnlockedSubtitle,
  toDayBars,
  toHeatRows,
  toStatCards,
  toTaskProgressRows,
} from "@/lib/format";
import { usePatient } from "@/lib/patient/PatientProvider";
import { SharedNoteCard } from "./SharedNoteCard";

type UnlockedData = Extract<SessionView, { state: "unlocked" }>;

export function UnlockedView({ view }: { view: UnlockedData }) {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const sessionId = view.session.id;
  const { summary, sharedNote } = view;

  useEffect(() => {
    api.sessions.recordViewOpened(id, sessionId).catch(() => undefined);
  }, [id, sessionId]);

  return (
    <main
      style={{
        flex: "999 1 560px",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "24px 40px 40px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      <PatientHeader
        subtitle={formatUnlockedSubtitle(view)}
        tab="session"
        right={
          <Pill tone="primary" icon="lock_open" padding="6px 12px">
            Dostępny dziś do 23:59
          </Pill>
        }
      />

      <p className="title" style={{ margin: 0, fontWeight: 500 }}>
        {formatSessionLead(summary)}
      </p>

      <section className="t-grid" aria-label="Podsumowanie tygodnia">
        {toStatCards(summary).map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <section className="t-grid" aria-label="Wykresy">
        <div className="t-card" style={{ flexBasis: "380px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2 className="title-sm" style={{ margin: 0 }}>
            Momenty w dniach tygodnia
          </h2>
          <DayBarChart days={toDayBars(summary)} label={formatDayChartLabel(view.window)} />
        </div>
        <div className="t-card" style={{ flexBasis: "380px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2 className="title-sm" style={{ margin: 0 }}>
            Pora dnia
          </h2>
          <TimeHeatmap rows={toHeatRows(summary)} days={DAY_LABELS} label={HEATMAP_LABEL} />
        </div>
      </section>

      <div className="t-grid" style={{ alignItems: "flex-start" }}>
        <section className="t-card" aria-labelledby="h-tasks" style={{ flexBasis: sharedNote ? "380px" : "420px" }}>
          <h2 id="h-tasks" className="title-sm" style={{ margin: "0 0 4px" }}>
            Zadania domowe
          </h2>
          {toTaskProgressRows(summary).map((row) => (
            <div key={row.taskId} className={sharedNote ? "t-trow t-trow--narrow" : "t-trow"}>
              <span className="body" style={{ flex: sharedNote ? "1 1 120px" : "1 1 220px", minWidth: sharedNote ? 0 : undefined }}>
                {row.title}
              </span>
              <span className="t-prog" aria-hidden="true">
                <i style={{ width: `${row.percent}%` }} />
              </span>
              <span className="label" style={{ flex: "none", minWidth: "48px", textAlign: "right" }}>
                {row.label}
              </span>
            </div>
          ))}
        </section>

        {sharedNote ? (
          <SharedNoteCard note={sharedNote} />
        ) : (
          <section
            aria-labelledby="h-notes"
            style={{
              flexBasis: "320px",
              boxSizing: "border-box",
              padding: "24px",
              borderRadius: "16px",
              border: "1.5px dashed var(--outline-strong)",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <span
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: "var(--surface-muted)",
                color: "var(--primary)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="edit_note" size={20} />
            </span>
            <h2 id="h-notes" className="title-sm" style={{ margin: 0 }}>
              Pacjentka pokaże notes na sesji
            </h2>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Notes zostaje w telefonie. Jeśli pacjentka zdecyduje się coś udostępnić, wybrane sekcje pojawią się tutaj w
              trakcie sesji.
            </p>
          </section>
        )}
      </div>

      <LockCaption>
        {sharedNote
          ? "Udostępnione sekcje nie są zapisywane w panelu. Gdy pacjentka zakończy udostępnianie, znikną z tego ekranu."
          : "Pacjentka widzi w aplikacji, że dziś otworzyłaś ten widok. Jutro znów się zamknie."}
      </LockCaption>
    </main>
  );
}
