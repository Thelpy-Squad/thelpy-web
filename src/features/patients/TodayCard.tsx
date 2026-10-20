"use client";

import { Button, Icon } from "@/components/ds";
import type { PatientSummary } from "@/lib/api/types";
import { formatTodayCardTitle } from "@/lib/format";

/** "Dziś" banner, shown only when a patient has a session today. */
export function TodayCard({ item }: { item: PatientSummary }) {
  return (
    <section
      aria-label="Dzisiejsza sesja"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "16px",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "20px 24px",
        borderRadius: "16px",
        background: "var(--primary-container)",
        color: "var(--on-primary-container)",
      }}
    >
      <div style={{ display: "flex", gap: "16px", alignItems: "center", minWidth: 0 }}>
        <span
          style={{
            flex: "none",
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            background: "var(--surface)",
            color: "var(--primary)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="event_available" size={24} />
        </span>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }}>
          <p className="title-sm" style={{ margin: 0 }}>
            {formatTodayCardTitle(item)}
          </p>
          <p className="body-sm" style={{ margin: 0 }}>
            Widok sesji jest dostępny do końca dnia. Jutro znów się zamknie.
          </p>
        </div>
      </div>
      <Button variant="tonal" icon="insights" href={`/patients/${item.patient.id}/session`}>
        Otwórz widok sesji
      </Button>
    </section>
  );
}
