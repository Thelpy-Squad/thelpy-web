"use client";

import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ds";
import { PatientHeader, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { formatHomeworkSubtitle } from "@/lib/format";
import { ActiveTaskSection, DoneTaskSection } from "./TaskCards";
import { TaskEditorPanel } from "./TaskEditorPanel";

/**
 * T05: list (no segment), new task ("new") and task editor (segment = taskId).
 * Mounted once by the homework layout, so the list stays loaded while the editor opens.
 */
export function HomeworkScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const segment = useSelectedLayoutSegment();
  const router = useRouter();
  const { show } = useSnackbar();
  const listHref = `/patients/${id}/homework`;
  const { data: tasks, error, loading, reload } = useApi(() => api.homework.list(id), [id]);

  const mode: "list" | "new" | "edit" = segment === null ? "list" : segment === "new" ? "new" : "edit";
  const selected = mode === "edit" && tasks ? tasks.find((t) => t.id === segment) : undefined;
  // An unknown or finished task id is not editable: go back to the list.
  const invalid = mode === "edit" && tasks !== undefined && (!selected || selected.status !== "active");

  useEffect(() => {
    if (invalid) router.replace(listHref);
  }, [invalid, listHref, router]);

  if (loading && !tasks) return <ScreenLoading />;
  if (error || !tasks) return <ScreenError onRetry={reload} />;
  if (invalid) return <ScreenLoading />;

  const active = tasks.filter((t) => t.status === "active");
  const done = tasks.filter((t) => t.status === "done");
  const editing = mode === "edit";

  async function restore(taskId: string) {
    try {
      await api.homework.restore(id, taskId);
      reload();
    } catch {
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
        subtitle={formatHomeworkSubtitle(tasks)}
        tab="homework"
        right={
          <Button
            variant={mode === "list" ? "filled" : "tonal"}
            icon="add"
            href={`/patients/${id}/homework/new`}
            style={{ textDecoration: "none" }}
          >
            Nowe zadanie
          </Button>
        }
      />
      {mode !== "list" ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 420px", minWidth: 0, display: "flex", flexDirection: "column", gap: "20px" }}>
            <ActiveTaskSection
              tasks={active}
              patientId={id}
              selectedId={editing ? (selected?.id ?? null) : null}
              constrained={false}
            />
            <DoneTaskSection tasks={done} onRestore={restore} constrained={false} />
          </div>
          <TaskEditorPanel key={editing ? selected?.id : "new"} patientId={id} task={selected ?? null} onSaved={reload} />
        </div>
      ) : (
        <>
          <ActiveTaskSection tasks={active} patientId={id} selectedId={null} constrained />
          <DoneTaskSection tasks={done} onRestore={restore} constrained />
        </>
      )}
    </main>
  );
}
