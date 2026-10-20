"use client";

import { Button, PatientTable } from "@/components/ds";
import { LockCaption, ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import { now } from "@/lib/clock";
import { formatPatientsSubtitle, toPatientTableRows } from "@/lib/format";
import { useApi } from "@/lib/hooks/useApi";
import { EmptyPatients } from "./EmptyPatients";
import { TodayCard } from "./TodayCard";

export function PatientsScreen() {
  const { data: items, error, loading, reload } = useApi(() => api.patients.list(), []);

  if (loading && !items) return <ScreenLoading />;
  if (error || !items) return <ScreenError onRetry={reload} />;

  const at = now();
  const todayItem = items.find((item) => item.sessionToday !== null);

  return (
    <main
      style={{
        flex: "999 1 560px",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "32px 40px",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <h1 className="display" style={{ margin: 0 }}>
            Pacjenci
          </h1>
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {formatPatientsSubtitle(at, items)}
          </p>
        </div>
        <Button variant="filled" icon="person_add" href="/patients/new">
          Dodaj pacjenta
        </Button>
      </header>

      {items.length === 0 ? (
        <EmptyPatients />
      ) : (
        <>
          {todayItem ? <TodayCard item={todayItem} /> : null}
          <section aria-label="Lista pacjentów" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <PatientTable rows={toPatientTableRows(items, at)} />
            <LockCaption>Panel zna tylko pseudonimy. Dane z aplikacji widać wyłącznie w dniu sesji danej osoby.</LockCaption>
          </section>
        </>
      )}
    </main>
  );
}
