"use client";

import { useState } from "react";
import { PatientHeader, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { ConnectionCodeCard } from "./ConnectionCodeCard";

/** Third patient tab ("Połącz"): QR pairing code + regeneration for linking a new device. */
export function PatientConnectScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const { show } = useSnackbar();
  const [regenerating, setRegenerating] = useState(false);
  const { data: code, error, loading, reload } = useApi(() => api.pairing.get(id), [id], {
    revalidateOnFocus: true,
  });

  if (loading && code === undefined) return <ScreenLoading />;
  if (error || code === undefined) return <ScreenError onRetry={reload} />;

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
      <PatientHeader tab="connect" />

      <section style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
        <ConnectionCodeCard
          code={code}
          onRegenerate={regenerate}
          regenerating={regenerating}
          showRegenerate
          style={{ flex: "none", width: "100%" }}
        />
      </section>
    </main>
  );
}
