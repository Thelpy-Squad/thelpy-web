"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banner, Button, WidgetToggle } from "@/components/ds";
import { PatientHeader, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import type { NoteSectionConfig, PatientConfig, Session, ToggleableWidgetId, WidgetId } from "@/lib/api/types";
import { CUSTOM_SECTION_ICON, MAX_NOTE_SECTIONS } from "@/lib/catalog/noteSections";
import { WIDGET_CATALOG } from "@/lib/catalog/widgets";
import { formatPatientSubtitle } from "@/lib/format";
import { usePatient } from "@/lib/patient/PatientProvider";
import { EndTherapyDialog } from "./EndTherapyDialog";
import { NoteSectionsCard } from "./NoteSectionsCard";
import { SessionCalendarCard } from "./SessionCalendarCard";

export interface ConfigFormProps {
  config: PatientConfig;
  sessions: Session[];
  dialogOpen: boolean;
}

const TOGGLEABLE: readonly ToggleableWidgetId[] = ["stress", "mood", "homework", "notes"];

function isToggleable(id: WidgetId): id is ToggleableWidgetId {
  return (TOGGLEABLE as readonly WidgetId[]).includes(id);
}

/** Form state starts from the loaded config; mounted with key={config.updatedAt}. */
export function ConfigForm({ config, sessions, dialogOpen }: ConfigFormProps) {
  const { patient } = usePatient();
  const router = useRouter();
  const { show } = useSnackbar();
  const id = patient.patient.id;
  const alias = patient.patient.alias;

  const [widgets, setWidgets] = useState(config.widgets);
  const [sections, setSections] = useState<NoteSectionConfig[]>(config.noteSections);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  function addSection() {
    const title = newTitle.trim();
    if (title === "" || sections.length >= MAX_NOTE_SECTIONS) return;
    setSections([
      ...sections,
      { id: "s-" + crypto.randomUUID(), title, kind: "custom", icon: CUSTOM_SECTION_ICON },
    ]);
    setNewTitle("");
  }

  async function save() {
    setSaving(true);
    try {
      await api.config.save(id, { widgets, noteSections: sections });
      show("Zapisano zmiany");
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setSaving(false);
    }
  }

  async function endTherapy() {
    setConfirming(true);
    try {
      await api.patients.endTherapy(id);
      router.replace("/patients");
    } catch {
      setConfirming(false);
      show("Nie udało się zapisać. Spróbuj ponownie.");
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
        gap: "20px",
      }}
    >
      <PatientHeader
        subtitle={formatPatientSubtitle(patient.patient)}
        tab="config"
        right={
          <Button variant={dialogOpen ? "tonal" : "filled"} icon="check" loading={saving} onClick={save}>
            Zapisz zmiany
          </Button>
        }
      />

      <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
        <section
          aria-labelledby="h-widgets"
          style={{ flex: "3 1 480px", minWidth: 0, display: "flex", flexDirection: "column", gap: "16px" }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <h2 id="h-widgets" className="title" style={{ margin: 0 }}>
              Co pacjent ma w aplikacji
            </h2>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Włączone moduły pojawią się na ekranie „Dziś”. Wyłączenie niczego nie usuwa z telefonu pacjenta.
            </p>
          </div>
          <div className="t-stack">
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
                <WidgetToggle key={wid} icon={w.icon} title={w.title} description={w.description} state={w.state} />
              );
            })}
          </div>
        </section>

        <div style={{ flex: "2 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: "24px" }}>
          <NoteSectionsCard
            sections={sections}
            newTitle={newTitle}
            onNewTitleChange={setNewTitle}
            onAdd={addSection}
            onRemove={(sectionId) => setSections(sections.filter((s) => s.id !== sectionId))}
          />

          <SessionCalendarCard schedule={patient.patient.schedule} sessions={sessions} />

          <Banner tone="privacy" title="Pacjent zobaczy zmiany">
            Po zapisaniu aplikacja {alias} pokaże krótką informację, co się zmieniło, przy najbliższym otwarciu.
          </Banner>

          <section
            aria-labelledby="h-end"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              paddingTop: "8px",
              borderTop: "1px solid var(--outline)",
            }}
          >
            <h2 id="h-end" className="title-sm" style={{ margin: 0 }}>
              Zakończenie terapii
            </h2>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Aplikacja pacjenta przejdzie w tryb tylko do odczytu, a widok sesji przestanie się otwierać.
            </p>
            <Button
              variant="destructive"
              icon="logout"
              href={`/patients/${id}/config/end`}
              style={{ alignSelf: "flex-start" }}
            >
              Zakończ terapię
            </Button>
          </section>
        </div>
      </div>

      {dialogOpen ? (
        <EndTherapyDialog
          alias={alias}
          confirming={confirming}
          onCancel={() => router.push(`/patients/${id}/config`)}
          onConfirm={endTherapy}
        />
      ) : null}
    </main>
  );
}
