"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Icon, WidgetToggle } from "@/components/ds";
import { PatientHeader, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import type { PatientConfig, ToggleableWidgetId, WidgetId } from "@/lib/api/types";
import { WIDGET_CATALOG } from "@/lib/catalog/widgets";
import { usePatient } from "@/lib/patient/PatientProvider";
import { DeletePatientDialog } from "./DeletePatientDialog";
import { EndTherapyDialog } from "./EndTherapyDialog";

export interface ConfigFormProps {
  config: PatientConfig;
  dialogOpen: boolean;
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
export function ConfigForm({ config, dialogOpen, onReload }: ConfigFormProps) {
  const { patient, setConfig, reloadConfig } = usePatient();
  const router = useRouter();
  const { show } = useSnackbar();
  const id = patient.patient.id;
  const alias = patient.patient.alias;

  const [widgets, setWidgets] = useState(config.widgets);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const hasChanges = TOGGLEABLE.some((k) => widgets[k] !== config.widgets[k]);

  async function save() {
    setSaving(true);
    try {
      const savedConfig = await api.config.save(id, { widgets, noteSections: config.noteSections });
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

        <div className="t-stack" style={{ width: "100%" }}>
          {WIDGET_CATALOG.map((w) => {
            const wid = w.id;
            const nav = WIDGET_NAV[wid];
            const isEnabled = isToggleable(wid) ? widgets[wid] : true;
            const action = nav ? (
              isEnabled ? (
                <Link
                  href={`/patients/${id}/${nav.path}`}
                  className="t-action-icon"
                  aria-label={nav.label}
                  title={nav.label}
                >
                  <Icon name="settings" size={26} />
                </Link>
              ) : (
                <span
                  className="t-action-icon"
                  aria-disabled="true"
                  aria-label={`${nav.label} (wyłączone)`}
                  title="Włącz moduł, aby przejść do ustawień"
                >
                  <Icon name="settings" size={26} />
                </span>
              )
            ) : undefined;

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
                  action={action}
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
                action={action}
              />
            );
          })}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
          <Button
            variant={dialogOpen ? "tonal" : "filled"}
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

      {patient.patient.status !== "ended" ? (
        <>
          <section
            aria-labelledby="h-end"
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
              <h2 id="h-end" className="title-sm" style={{ margin: 0 }}>
                Zakończenie terapii
              </h2>
              <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                Aplikacja pacjenta przejdzie w tryb tylko do odczytu, a widok sesji przestanie się otwierać.
              </p>
            </div>
            <Button
              variant="destructive"
              icon="logout"
              href={`/patients/${id}/config/end`}
            >
              Zakończ terapię
            </Button>
          </section>

          {divider}
        </>
      ) : null}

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

      {dialogOpen ? (
        <EndTherapyDialog
          alias={alias}
          confirming={confirming}
          onCancel={() => router.push(`/patients/${id}/config`)}
          onConfirm={endTherapy}
        />
      ) : null}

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
