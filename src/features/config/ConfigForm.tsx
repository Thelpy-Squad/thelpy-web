"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Chip, WidgetToggle } from "@/components/ds";
import { PatientHeader, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import type { PatientConfig, ToggleableWidgetId, WidgetId } from "@/lib/api/types";
import {
  THERAPEUTIC_APPROACHES,
  WIDGET_CATALOG,
  matchesApproaches,
  type TherapeuticApproach,
} from "@/lib/catalog/widgets";
import { usePatient } from "@/lib/patient/PatientProvider";
import { DeletePatientDialog } from "./DeletePatientDialog";

export interface ConfigFormProps {
  config: PatientConfig;
  onReload?: () => void;
}

const TOGGLEABLE: readonly ToggleableWidgetId[] = ["stress", "mood", "homework", "notes"];

const WIDGET_NAV: Partial<Record<WidgetId, { path: string; label: string }>> = {
  stress: { path: "stress-moments", label: "Przejdź do momentów stresowych" },
  mood: { path: "mood", label: "Przejdź do samopoczucia" },
  homework: { path: "homework", label: "Przejdź do zadań domowych" },
  notes: { path: "notes", label: "Przejdź do notatek" },
};

function isToggleable(id: WidgetId): id is ToggleableWidgetId {
  return (TOGGLEABLE as readonly WidgetId[]).includes(id);
}

/** Form state starts from the loaded config; mounted with key={config.updatedAt}. */
export function ConfigForm({ config, onReload }: ConfigFormProps) {
  const { patient, setConfig, reloadConfig } = usePatient();
  const router = useRouter();
  const { show } = useSnackbar();
  const id = patient.patient.id;
  const alias = patient.patient.alias;

  const [widgets, setWidgets] = useState(config.widgets);
  const [selectedApproaches, setSelectedApproaches] = useState<TherapeuticApproach[]>([]);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const hasChanges = TOGGLEABLE.some((k) => widgets[k] !== config.widgets[k]);
  const visibleWidgets = WIDGET_CATALOG.filter((w) => matchesApproaches(w.approaches, selectedApproaches));

  function toggleApproach(approach: TherapeuticApproach) {
    setSelectedApproaches((prev) =>
      prev.includes(approach) ? prev.filter((item) => item !== approach) : [...prev, approach],
    );
  }

  function toggleFiltersExpanded() {
    if (filtersExpanded) {
      setSelectedApproaches([]);
      setFiltersExpanded(false);
    } else {
      setFiltersExpanded(true);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const savedConfig = await api.config.saveWidgets(id, widgets);
      if (setConfig) setConfig(savedConfig);
      else if (reloadConfig) await reloadConfig();
      show("Zapisano zmiany");
      onReload?.();
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setSaving(false);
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

  const divider = <hr style={{ border: "none", borderTop: "1px solid var(--outline)", margin: 0, width: "100%" }} />;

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
      <PatientHeader tab="config" />

      <section
        aria-labelledby="h-widgets"
        style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <h2 id="h-widgets" className="title" style={{ margin: 0 }}>
            Co pacjent ma w aplikacji
          </h2>
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Włączone moduły pojawią się na ekranie „Dziś”. Wyłączenie niczego nie usuwa z telefonu pacjenta.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filtruj narzędzia według nurtu terapeutycznego"
          style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}
        >
          <Chip
            label="Wszystkie"
            selected={selectedApproaches.length === 0}
            onClick={() => setSelectedApproaches([])}
          />
          {filtersExpanded
            ? THERAPEUTIC_APPROACHES.map((approach) => (
                <Chip
                  key={approach}
                  label={approach}
                  selected={selectedApproaches.includes(approach)}
                  onClick={() => toggleApproach(approach)}
                />
              ))
            : null}
          <Button
            variant="text"
            size="small"
            icon={filtersExpanded ? "expand_less" : "expand_more"}
            ariaLabel={filtersExpanded ? "Zwiń filtry" : "Rozwiń filtry"}
            onClick={toggleFiltersExpanded}
          >
            {filtersExpanded ? "Zwiń" : "Rozwiń filtry"}
          </Button>
        </div>

        <div className="t-stack" style={{ width: "100%" }}>
          {visibleWidgets.map((w) => {
            const wid = w.id;
            const nav = WIDGET_NAV[wid];
            const isEnabled = isToggleable(wid) ? widgets[wid] : true;
            const href = nav && isEnabled ? `/patients/${id}/${nav.path}` : undefined;

            if (w.state === "normal" && isToggleable(wid)) {
              return (
                <WidgetToggle
                  key={wid}
                  icon={w.icon}
                  title={w.title}
                  description={w.description}
                  tags={w.approaches}
                  state="normal"
                  checked={widgets[wid]}
                  onChange={(v) => setWidgets((prev) => ({ ...prev, [wid]: v }))}
                  href={href}
                  linkLabel={nav?.label}
                  disabledHint={nav && !isEnabled ? "Włącz moduł, aby przejść do ustawień" : undefined}
                />
              );
            }
            return (
              <WidgetToggle
                key={wid}
                icon={w.icon}
                title={w.title}
                description={w.description}
                tags={w.approaches}
                state={w.state}
                href={href}
                linkLabel={nav?.label}
              />
            );
          })}
        </div>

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

      {divider}

      <section
        aria-labelledby="h-delete"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: "12px",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "center" }}>
          <h2 id="h-delete" className="title-sm" style={{ margin: 0 }}>
            Usuwanie pacjenta
          </h2>
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Trwałe usunięcie pacjenta, powiązanych danych oraz unieważnienie dostępu do aplikacji mobilnej.
          </p>
        </div>
        <Button
          variant="destructive"
          icon="delete"
          onClick={() => setDeleteDialogOpen(true)}
        >
          Usuń pacjenta
        </Button>
      </section>

      {deleteDialogOpen ? (
        <DeletePatientDialog
          alias={alias}
          deleting={deleting}
          onCancel={() => setDeleteDialogOpen(false)}
          onConfirm={deletePatient}
        />
      ) : null}
    </main>
  );
}
