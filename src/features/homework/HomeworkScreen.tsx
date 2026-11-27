"use client";

import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useEffect } from "react";
import { PatientHeader, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { ActiveTaskSection, DoneTaskSection, TaskStatsSection } from "./TaskCards";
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
  const { data: tasks, error, loading, reload: reloadTasks } = useApi(() => api.homework.list(id), [id], {
    revalidateOnFocus: true,
  });
  const { data: progress, reload: reloadProgress } = useApi(() => api.homework.getProgress(id), [id], {
    pollMs: 15000,
    revalidateOnFocus: true,
  });

  const reload = () => {
    reloadTasks();
    reloadProgress();
  };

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
      <PatientHeader tab="homework" />
      {mode !== "list" ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 420px", minWidth: 0, display: "flex", flexDirection: "column", gap: "24px" }}>
            <TaskStatsSection rows={progress ?? []} />
            {divider}
            <ActiveTaskSection
              tasks={active}
              patientId={id}
              selectedId={editing ? (selected?.id ?? null) : null}
              buttonVariant="tonal"
            />
            {done.length > 0 && (
              <>
                {divider}
                <DoneTaskSection tasks={done} onRestore={restore} />
              </>
            )}
          </div>
          <TaskEditorPanel key={editing ? selected?.id : "new"} patientId={id} task={selected ?? null} onSaved={reload} />
        </div>
      ) : (
        <>
          <TaskStatsSection rows={progress ?? []} />
          {divider}
          <ActiveTaskSection
            tasks={active}
            patientId={id}
            selectedId={null}
            buttonVariant="filled"
          />
          {done.length > 0 && (
            <>
              {divider}
              <DoneTaskSection tasks={done} onRestore={restore} />
            </>
          )}
        </>
      )}
    </main>
  );
}
