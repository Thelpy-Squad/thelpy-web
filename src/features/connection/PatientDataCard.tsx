"use client";

import { FREQUENCY_OPTIONS, WEEKDAY_OPTIONS } from "@/lib/catalog/schedule";
import type { ScheduleRule, Weekday } from "@/lib/api/types";

export interface PatientDataValue {
  alias: string;
  therapyStartDate: string;
  weekday: Weekday;
  time: string;
  frequency: ScheduleRule["frequency"];
}

/** Card A „Dane w panelu": pseudonym (editable), start date and the fixed session time. */
export function PatientDataCard({
  value,
  onChange,
  readOnly,
}: {
  value: PatientDataValue;
  onChange?: (next: PatientDataValue) => void;
  readOnly: boolean;
}) {
  const set = (patch: Partial<PatientDataValue>) => onChange?.({ ...value, ...patch });

  return (
    <section
      className="t-card"
      aria-label="Dane pacjenta"
      style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: "20px" }}
    >
      <h2 className="title" style={{ margin: 0 }}>
        Dane w panelu
      </h2>
      <label className="th-field">
        <span className="label">Pseudonim</span>
        <input
          className="th-input"
          value={value.alias}
          readOnly={readOnly}
          onChange={(e) => set({ alias: e.target.value })}
          placeholder="np. P-41"
        />
        <span className="caption" style={{ color: "var(--text-secondary)" }}>
          Pseudonim pacjenta. Nie podawaj pełnych danych osobowych ani inicjałów.
        </span>
      </label>
      <label className="th-field">
        <span className="label">Data rozpoczęcia terapii</span>
        <input
          className="th-input"
          type="date"
          value={value.therapyStartDate}
          readOnly={readOnly}
          onChange={(e) => set({ therapyStartDate: e.target.value })}
        />
      </label>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <span className="label">Stały termin sesji</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
          <label className="th-field" style={{ flex: "1 1 160px" }}>
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              Dzień tygodnia
            </span>
            <select
              className="th-input"
              value={String(value.weekday)}
              aria-readonly={readOnly ? "true" : undefined}
              onChange={(e) => {
                if (!readOnly) set({ weekday: Number(e.target.value) as Weekday });
              }}
            >
              {WEEKDAY_OPTIONS.map((o) => (
                <option key={o.value} value={String(o.value)}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="th-field" style={{ flex: "1 1 120px" }}>
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              Godzina
            </span>
            <input
              className="th-input"
              type="time"
              value={value.time}
              readOnly={readOnly}
              onChange={(e) => set({ time: e.target.value })}
            />
          </label>
          <label className="th-field" style={{ flex: "1 1 140px" }}>
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              Co ile
            </span>
            <select
              className="th-input"
              value={value.frequency}
              aria-readonly={readOnly ? "true" : undefined}
              onChange={(e) => {
                if (!readOnly) set({ frequency: e.target.value as ScheduleRule["frequency"] });
              }}
            >
              {FREQUENCY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <span className="caption" style={{ color: "var(--text-secondary)" }}>
          Na tej podstawie widok sesji otwiera się w dniu spotkania. Pojedyncze terminy zmienisz później w konfiguracji.
        </span>
      </div>
    </section>
  );
}
