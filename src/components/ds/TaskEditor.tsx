"use client";

import { useState, type FormEvent } from "react";
import type { WeekdayShort } from "@/lib/api/types";
import { Button } from "./Button";
import { cx } from "./cx";
import { EmotionChip } from "./EmotionChip";

const WEEKDAYS: WeekdayShort[] = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

export interface TaskEditorValue {
  title: string;
  description: string;
  kind: "once" | "recurring";
  /** Always in week order (pn..nd). */
  days: WeekdayShort[];
  /** 'YYYY-MM-DD' or null. */
  due: string | null;
  /** 'HH:mm' */
  reminder: string;
}

export interface TaskEditorProps {
  defaultValue?: {
    title?: string;
    description?: string;
    kind?: "once" | "recurring";
    days?: WeekdayShort[];
    due?: string;
    reminder?: string;
  };
  onSubmit?: (v: TaskEditorValue) => void;
  onCancel?: () => void;
  /** Shows the spinner on "Zapisz zadanie". */
  submitting?: boolean;
}

/** Fields are controlled internally from `defaultValue`; remount with a new `key` to reset. */
export function TaskEditor({ defaultValue, onSubmit, onCancel, submitting }: TaskEditorProps) {
  const v = defaultValue || {};
  const [title, setTitle] = useState(v.title || "");
  const [description, setDescription] = useState(v.description || "");
  const [kind, setKind] = useState<"once" | "recurring">(v.kind || "recurring");
  const [days, setDays] = useState<WeekdayShort[]>(v.days || WEEKDAYS);
  const [due, setDue] = useState(v.due || "");
  const [reminder, setReminder] = useState(v.reminder || "21:00");

  function toggleDay(d: WeekdayShort) {
    setDays(days.indexOf(d) >= 0 ? days.filter((x) => x !== d) : days.concat([d]));
  }

  const valid =
    title.trim() !== "" && (kind === "recurring" ? days.length > 0 : due !== "");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid || submitting) return;
    onSubmit?.({
      title,
      description,
      kind,
      days: WEEKDAYS.filter((d) => days.includes(d)),
      due: due === "" ? null : due,
      reminder,
    });
  }

  return (
    <form className="th-card th-editor" onSubmit={handleSubmit}>
      <label className="th-field">
        <span className="label">Tytuł</span>
        <input className="th-input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="th-field">
        <span className="label">Opis dla pacjenta</span>
        <textarea
          className="th-input"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <div className="th-field">
        <span className="label">Rodzaj</span>
        <div className="th-seg" role="radiogroup">
          {(
            [
              ["once", "Jednorazowe"],
              ["recurring", "Cykliczne"],
            ] as const
          ).map(([id, label]) => {
            const on = kind === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on ? "true" : "false"}
                className={cx("th-seg-item", on && "th-seg-on")}
                onClick={() => setKind(id)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      {kind === "recurring" ? (
        <div className="th-field">
          <span className="label">Dni</span>
          <div className="th-days">
            {WEEKDAYS.map((d) => (
              <EmotionChip key={d} label={d} selected={days.indexOf(d) >= 0} onClick={() => toggleDay(d)} />
            ))}
          </div>
        </div>
      ) : (
        <label className="th-field">
          <span className="label">Termin</span>
          <input className="th-input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
      )}
      <label className="th-field th-field-inline">
        <span className="label">Przypomnienie</span>
        <input className="th-input" type="time" value={reminder} onChange={(e) => setReminder(e.target.value)} />
      </label>
      <div className="th-editor-actions">
        <Button variant="text" onClick={() => onCancel?.()}>
          Anuluj
        </Button>
        <Button type="submit" disabled={!valid} loading={submitting}>
          Zapisz zadanie
        </Button>
      </div>
    </form>
  );
}
