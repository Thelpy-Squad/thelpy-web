"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ds";
import { Crumb, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { DeletePatientDialog } from "@/features/config/DeletePatientDialog";
import { api } from "@/lib/api";
import { formatSavedSubtitle } from "@/lib/format";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { ConnectionCodeCard } from "./ConnectionCodeCard";
import { PatientDataCard } from "./PatientDataCard";

/** T03 for a saved pending patient: read-only data and the current pairing code. */
export function ConnectionScreen() {
  const router = useRouter();
  const { patient } = usePatient();
  const id = patient.patient.id;
  const { show } = useSnackbar();
  const [regenerating, setRegenerating] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data: code, error, loading, reload } = useApi(() => api.pairing.get(id), [id]);

  if (loading && !code) return <ScreenLoading />;
  if (error || !code) return <ScreenError onRetry={reload} />;

  const p = patient.patient;

  async function regenerate() {
    setRegenerating(true);
    try {
      await api.pairing.regenerate(id);
      reload();
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setRegenerating(false);
    }
  }

  async function deletePatient() {
    setDeleting(true);
    try {
      await api.patients.delete(id);
      router.replace("/patients");
    } catch {
      setDeleting(false);
      show("Nie udało się zapisać. Spróbuj ponownie.");
    }
  }

  return (
    <main
      style={{
        flex: "999 1 560px",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "24px 40px 32px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      <header style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <Crumb />
        <h1 className="display" style={{ margin: 0 }}>
          {p.alias}
        </h1>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          {formatSavedSubtitle(p)}
        </p>
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
        <PatientDataCard
          readOnly
          scheduleEnabled={p.schedule !== null}
          value={{
            alias: p.alias,
            therapyStartDate: p.therapyStartDate,
            weekday: p.schedule?.weekday ?? 1,
            time: p.schedule?.time ?? "",
            frequency: p.schedule?.frequency ?? "weekly",
          }}
        />
        <ConnectionCodeCard
          code={code}
          onRegenerate={regenerate}
          regenerating={regenerating}
        />
      </div>

      <div style={{ display: "flex", gap: "12px", justifyContent: "space-between", flexWrap: "wrap", paddingTop: "4px" }}>
        <Button variant="destructive" icon="delete" onClick={() => setDeleteDialogOpen(true)}>
          Usuń pacjenta
        </Button>
        <Button variant="text" href="/patients">
          Wróć do listy
        </Button>
      </div>

      {deleteDialogOpen ? (
        <DeletePatientDialog
          alias={p.alias}
          deleting={deleting}
          onCancel={() => setDeleteDialogOpen(false)}
          onConfirm={deletePatient}
        />
      ) : null}
    </main>
  );
}
