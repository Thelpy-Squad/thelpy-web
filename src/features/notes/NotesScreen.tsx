"use client";

import { useState } from "react";
import { Button } from "@/components/ds";
import { PatientHeader, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import type { NoteSectionConfig, PatientConfig } from "@/lib/api/types";
import { CUSTOM_SECTION_ICON, MAX_NOTE_SECTIONS } from "@/lib/catalog/noteSections";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { NoteSectionsCard } from "./NoteSectionsCard";

export function NotesScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const { data: config, error, loading, reload } = useApi(() => api.config.get(id), [id]);

  if (loading && !config) return <ScreenLoading />;
  if (error || !config) return <ScreenError onRetry={reload} />;

  return <NotesContent key={config.updatedAt} config={config} patientId={id} onReload={reload} />;
}

function NotesContent({
  config,
  patientId,
  onReload,
}: {
  config: PatientConfig;
  patientId: string;
  onReload: () => void;
}) {
  const { show } = useSnackbar();
  const [sections, setSections] = useState<NoteSectionConfig[]>(config.noteSections);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const hasChanges =
    sections.length !== config.noteSections.length ||
    sections.some((s, i) => s.id !== config.noteSections[i]?.id || s.title !== config.noteSections[i]?.title);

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
      await api.config.save(patientId, { widgets: config.widgets, noteSections: sections });
      show("Zapisano zmiany");
      onReload();
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setSaving(false);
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
      <PatientHeader tab="notes" />
      <section style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
        <NoteSectionsCard
          sections={sections}
          newTitle={newTitle}
          onNewTitleChange={setNewTitle}
          onAdd={addSection}
          onRemove={(sectionId) => setSections(sections.filter((s) => s.id !== sectionId))}
        />
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
          <Button
            variant="filled"
            icon="check"
            loading={saving}
            disabled={!hasChanges}
            onClick={save}
          >
            Zapisz zmiany
          </Button>
        </div>
      </section>
    </main>
  );
}
