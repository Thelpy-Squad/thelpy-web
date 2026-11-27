"use client";

import { Button, PatientTable } from "@/components/ds";
import { ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import { now } from "@/lib/clock";
import { formatPatientsSubtitle, toPatientTableRows } from "@/lib/format";
import { useApi } from "@/lib/hooks/useApi";
import { EmptyPatients } from "./EmptyPatients";

export function PatientsScreen() {
  const { data: items, error, loading, reload } = useApi(() => api.patients.list(), [], {
    pollMs: 15000,
    revalidateOnFocus: true,
  });

  if (loading && !items) return <ScreenLoading />;
  if (error || !items) return <ScreenError onRetry={reload} />;

  const at = now();

  return (
    <main
      style={{
        flex: 1,
        minHeight: "100%",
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
          <section aria-label="Lista pacjentów" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <PatientTable rows={toPatientTableRows(items, at)} />
          </section>
        </>
      )}
    </main>
  );
}
