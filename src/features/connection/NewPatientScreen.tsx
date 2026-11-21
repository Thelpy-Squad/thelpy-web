"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Icon, WidgetToggle } from "@/components/ds";
import { Crumb, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api/errors";
import type { PatientDraft, ToggleableWidgetId, WidgetId } from "@/lib/api/types";
import { DEFAULT_NOTE_SECTIONS } from "@/lib/catalog/noteSections";
import { DEFAULT_SESSION_MINUTES } from "@/lib/catalog/schedule";
import { WIDGET_CATALOG } from "@/lib/catalog/widgets";
import { useApi } from "@/lib/hooks/useApi";
import { ConnectionCodeCard } from "./ConnectionCodeCard";
import { PatientDataCard, type PatientDataValue } from "./PatientDataCard";

const TOGGLEABLE: readonly ToggleableWidgetId[] = ["stress", "mood", "homework", "notes"];

function isToggleable(id: WidgetId): id is ToggleableWidgetId {
  return (TOGGLEABLE as readonly WidgetId[]).includes(id);
}

const VALIDATION_MESSAGES: Record<string, string> = {
  alias: "Podaj pseudonim pacjenta.",
  therapyStartDate: "Podaj poprawną datę rozpoczęcia terapii.",
  weekday: "Wybierz poprawny dzień tygodnia.",
  time: "Podaj poprawną godzinę sesji.",
  frequency: "Wybierz poprawną częstotliwość sesji.",
  lengthMinutes: "Podaj poprawny czas trwania sesji.",
};

/** T03 „Nowy pacjent": creates the pseudonym draft, sets the session slot and shows the pairing code. */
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
    alias: "",
    therapyStartDate: draft.defaults.therapyStartDate,
    weekday: draft.defaults.schedule.weekday,
    time: draft.defaults.schedule.time,
    frequency: draft.defaults.schedule.frequency,
  });
  const [scheduleEnabled, setScheduleEnabled] = useState(true);
  const [widgets, setWidgets] = useState<Record<ToggleableWidgetId, boolean>>({
    stress: true,
    mood: true,
    homework: true,
    notes: true,
  });
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const canSave = form.therapyStartDate !== "" && form.alias.trim() !== "" && (!scheduleEnabled || form.time !== "");

  async function save() {
    setSaving(true);
    setErrorMessage(null);
    try {
      const created = await api.patients.create({
        draftId: draft.id,
        alias: form.alias.trim(),
        therapyStartDate: form.therapyStartDate,
        schedule: scheduleEnabled
          ? {
              weekday: form.weekday,
              time: form.time,
              frequency: form.frequency,
              lengthMinutes: DEFAULT_SESSION_MINUTES,
            }
          : undefined,
      });
      if (TOGGLEABLE.some((k) => !widgets[k])) {
        const currentConfig = await api.config.get(created.id);
        await api.config.save(created.id, {
          widgets,
          noteSections:
            currentConfig.noteSections.length > 0 ? currentConfig.noteSections : DEFAULT_NOTE_SECTIONS,
        });
      }
      router.push("/patients");
    } catch (err) {
      setSaving(false);
      if (err instanceof ApiError && err.code === "conflict" && err.message) {
        setErrorMessage(err.message);
        return;
      }
      if (err instanceof ApiError && err.code === "validation") {
        setErrorMessage(
          VALIDATION_MESSAGES[err.message] ?? (err.message || "Sprawdź poprawność wprowadzonych danych."),
        );
        return;
      }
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

      <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "stretch" }}>
        <PatientDataCard
          value={form}
          onChange={(next) => {
            setErrorMessage(null);
            setForm(next);
          }}
          readOnly={false}
          scheduleEnabled={scheduleEnabled}
          onScheduleEnabledChange={setScheduleEnabled}
        />
        <ConnectionCodeCard
          code={draft.code}
          onRegenerate={onRefreshCode}
          regenerating={refreshing}
        />
      </div>

      <section
        aria-labelledby="h-new-widgets"
        style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <h2 id="h-new-widgets" className="title" style={{ margin: 0 }}>
            Co pacjent ma w aplikacji
          </h2>
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Włączone moduły pojawią się na ekranie „Dziś” po połączeniu aplikacji. Możesz je zmienić później w opcjach.
          </p>
        </div>

        <div className="t-stack" style={{ width: "100%" }}>
          {WIDGET_CATALOG.map((w) => {
            const wid = w.id;
            if (w.state === "normal" && isToggleable(wid)) {
              return (
                <WidgetToggle
                  key={wid}
                  icon={w.icon}
                  title={w.title}
                  description={w.description}
                  state="normal"
                  checked={widgets[wid]}
                  onChange={(v) => setWidgets((prev) => ({ ...prev, [wid]: v }))}
                />
              );
            }
            return (
              <WidgetToggle
                key={wid}
                icon={w.icon}
                title={w.title}
                description={w.description}
                state={w.state}
              />
            );
          })}
        </div>
      </section>

      {errorMessage ? (
        <p
          role="alert"
          className="body-sm"
          style={{
            margin: 0,
            display: "flex",
            gap: "8px",
            alignItems: "flex-start",
            padding: "12px 16px",
            borderRadius: "8px",
            background: "var(--surface)",
            color: "var(--error)",
            boxShadow: "inset 0 0 0 1px var(--error)",
          }}
        >
          <Icon name="info" size={20} style={{ flexShrink: 0, marginTop: "1px" }} />
          <span>{errorMessage}</span>
        </p>
      ) : null}

      <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", flexWrap: "wrap", paddingTop: "4px" }}>
        <Button variant="filled" icon="check" loading={saving} disabled={!canSave} onClick={save}>
          Gotowe
        </Button>
      </div>
    </main>
  );
}
