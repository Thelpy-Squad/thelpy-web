"use client";

import Link from "next/link";
import { Button, EmptyState, Icon } from "@/components/ds";
import type { HomeworkTask, TaskProgressRow } from "@/lib/api/types";
import { formatDoneTaskMeta, formatTaskReminder, formatTaskSchedule, taskScheduleIcon } from "@/lib/format";

/** "Statystyki" section: task progress rows in a full-width t-card. */
export function TaskStatsSection({
  rows,
}: {
  rows: TaskProgressRow[];
}) {
  return (
    <section
      aria-labelledby="h-stats"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        width: "100%",
      }}
    >
      <h2 id="h-stats" className="title" style={{ margin: 0 }}>
        Statystyki
      </h2>
      <div className="t-card" style={{ width: "100%", boxSizing: "border-box" }}>
        {rows.length === 0 ? (
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Brak aktywnych zadań w tym tygodniu.
          </p>
        ) : (
          rows.map((row) => (
            <div key={row.taskId} className="t-trow">
              <span className="body" style={{ flex: "1 1 220px", minWidth: 0 }}>
                {row.title}
              </span>
              <span className="t-prog" aria-hidden="true">
                <i style={{ width: `${row.percent}%` }} />
              </span>
              <span className="label" style={{ flex: "none", minWidth: "48px", textAlign: "right" }}>
                {row.label}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/** "Aktywne" section: link cards plus the privacy caption. */
export function ActiveTaskSection({
  tasks,
  patientId,
  selectedId,
  buttonVariant = "filled",
}: {
  tasks: HomeworkTask[];
  patientId: string;
  selectedId: string | null;
  buttonVariant?: "filled" | "tonal";
}) {
  return (
    <section
      aria-labelledby="h-active"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        width: "100%",
      }}
    >
      <h2 id="h-active" className="title" style={{ margin: 0 }}>
        Aktywne
      </h2>
      {tasks.length === 0 ? (
        <div className="t-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
          <EmptyState
            hideArt
            title="Nic tu jeszcze nie ma"
            body="Dodaj pierwsze zadanie, gdy ustalicie je na sesji."
          />
          <Button variant="tonal" icon="add" href={`/patients/${patientId}/homework/new`}>
            Nowe zadanie
          </Button>
        </div>
      ) : null}
      {tasks.map((task) => (
        <Link
          key={task.id}
          className="t-task"
          href={`/patients/${patientId}/homework/${task.id}`}
          aria-current={task.id === selectedId ? "true" : undefined}
        >
          <span className="t-ticon">
            <Icon name={task.icon} size={20} />
          </span>
          <div style={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
            <p className="title-sm" style={{ margin: 0 }}>
              {task.title}
            </p>
            <p className="t-meta caption" style={{ margin: 0 }}>
              <span>
                <Icon name={taskScheduleIcon(task)} size={16} />
                {formatTaskSchedule(task)}
              </span>
              <span>
                <Icon name="notifications" size={16} />
                {formatTaskReminder(task)}
              </span>
            </p>
          </div>
          <Icon name="chevron_right" size={20} />
        </Link>
      ))}

      {tasks.length > 0 ? (
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
          <Button
            variant={buttonVariant}
            icon="add"
            href={`/patients/${patientId}/homework/new`}
            style={{ textDecoration: "none" }}
          >
            Nowe zadanie
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** "Zakończone" section: muted, non-link rows with "Przywróć". Renders nothing when empty. */
export function DoneTaskSection({
  tasks,
  onRestore,
}: {
  tasks: HomeworkTask[];
  onRestore: (taskId: string) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <section
      aria-labelledby="h-done"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        width: "100%",
      }}
    >
      <h2 id="h-done" className="title-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
        Zakończone
      </h2>
      {tasks.map((task) => (
        <div key={task.id} className="t-task" style={{ background: "transparent" }}>
          <span className="t-ticon" style={{ background: "var(--surface-muted)", color: "var(--text-secondary)" }}>
            <Icon name={task.icon} size={20} />
          </span>
          <div style={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
            <p className="body" style={{ margin: 0 }}>
              {task.title}
            </p>
            <p className="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
              {formatDoneTaskMeta(task)}
            </p>
          </div>
          <Button variant="text" size="small" icon="replay" onClick={() => onRestore(task.id)}>
            Przywróć
          </Button>
        </div>
      ))}
    </section>
  );
}
