"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ds";
import { Crumb, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import type { PatientDraft } from "@/lib/api/types";
import { DEFAULT_SESSION_MINUTES } from "@/lib/catalog/schedule";
import { now } from "@/lib/clock";
import { useApi } from "@/lib/hooks/useApi";
import { ConnectionCodeCard } from "./ConnectionCodeCard";
import { PatientDataCard, type PatientDataValue } from "./PatientDataCard";

/** T03 "Nowy pacjent": creates the pseudonym draft, sets the session slot and shows the pairing code. */
export function NewPatientScreen() {
  const { data: draft, error, loading, reload } = useApi(() => api.patients.getDraft(), []);

  if (loading && !draft) return <ScreenLoading />;
  if (error || !draft) return <ScreenError onRetry={reload} />;

  return <NewPatientForm key={draft.id} draft={draft} onRefreshCode={reload} refreshing={loading} />;
}

function NewPatientForm({
  draft,
  onRefreshCode,
  refreshing,
}: {
  draft: PatientDraft;
  onRefreshCode: () => void;
  refreshing: boolean;
}) {
  const router = useRouter();
  const { show } = useSnackbar();
  const [form, setForm] = useState<PatientDataValue>({
    therapyStartDate: draft.defaults.therapyStartDate,
    weekday: draft.defaults.schedule.weekday,
    time: draft.defaults.schedule.time,
    frequency: draft.defaults.schedule.frequency,
  });
  const [saving, setSaving] = useState(false);
  const current = now();
  const canSave = form.therapyStartDate !== "" && form.time !== "";

  async function save() {
    setSaving(true);
    try {
      await api.patients.create({
        draftId: draft.id,
        therapyStartDate: form.therapyStartDate,
        schedule: {
          weekday: form.weekday,
          time: form.time,
          frequency: form.frequency,
          lengthMinutes: DEFAULT_SESSION_MINUTES,
        },
      });
      router.push("/patients");
    } catch {
      setSaving(false);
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
          Nowy pacjent
        </h1>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Pacjent wpisze kod w aplikacji Thelpy, najlepiej razem z Tobą na sesji.
        </p>
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
        <PatientDataCard alias={draft.alias} value={form} onChange={setForm} readOnly={false} />
        <ConnectionCodeCard
          code={draft.code}
          now={current}
          onRegenerate={onRefreshCode}
          regenerating={refreshing}
        />
      </div>

      <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", flexWrap: "wrap", paddingTop: "4px" }}>
        <Button variant="filled" icon="check" loading={saving} disabled={!canSave} onClick={save}>
          Gotowe
        </Button>
      </div>
    </main>
  );
}
