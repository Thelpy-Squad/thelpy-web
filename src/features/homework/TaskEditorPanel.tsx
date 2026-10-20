"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banner, TaskEditor, type TaskEditorValue } from "@/components/ds";
import { useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import type { HomeworkTask } from "@/lib/api/types";

/** Right column of the editor: creates (task null) or updates a task, then returns to the list. */
export function TaskEditorPanel({
  patientId,
  task,
  onSaved,
}: {
  patientId: string;
  task: HomeworkTask | null;
  onSaved: () => void;
}) {
  const router = useRouter();
  const { show } = useSnackbar();
  const [saving, setSaving] = useState(false);
  const listHref = `/patients/${patientId}/homework`;

  async function handleSubmit(value: TaskEditorValue) {
    setSaving(true);
    try {
      if (task) {
        await api.homework.update(patientId, task.id, value);
      } else {
        await api.homework.create(patientId, value);
      }
      show("Zapisano zadanie");
      onSaved();
      router.push(listHref);
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="h-edit"
      style={{ flex: "1 1 420px", minWidth: 0, display: "flex", flexDirection: "column", gap: "12px" }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <h2 id="h-edit" className="title" style={{ margin: 0 }}>
          {task ? "Edycja zadania" : "Nowe zadanie"}
        </h2>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Opis pacjent zobaczy w aplikacji dokładnie tak, jak go wpiszesz.
        </p>
      </div>
      <TaskEditor
        key={task?.id ?? "new"}
        defaultValue={
          task
            ? {
                title: task.title,
                description: task.description,
                kind: task.kind,
                days: task.days,
                due: task.due ?? undefined,
                reminder: task.reminder,
              }
            : undefined
        }
        submitting={saving}
        onSubmit={handleSubmit}
        onCancel={() => router.push(listHref)}
      />
      {task ? (
        <Banner tone="privacy" title="Pacjent dostanie powiadomienie">
          {`„Zmieniono zadanie: ${task.title}”. Wcześniejsze wykonania zostają bez zmian.`}
        </Banner>
      ) : null}
    </section>
  );
}
