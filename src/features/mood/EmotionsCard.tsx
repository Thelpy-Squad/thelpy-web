"use client";

import type { KeyboardEvent } from "react";
import { Button, Icon } from "@/components/ds";
import { cx } from "@/components/ds/cx";
import type { EmotionValence, PatientEmotion } from "@/lib/api/types";

export interface EmotionsCardProps {
  emotions: PatientEmotion[];
  newName: string;
  newValence: EmotionValence;
  onNewNameChange: (v: string) => void;
  onNewValenceChange: (v: EmotionValence) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

export function EmotionsCard({
  emotions,
  newName,
  newValence,
  onNewNameChange,
  onNewValenceChange,
  onAdd,
  onRemove,
}: EmotionsCardProps) {
  const trimmed = newName.trim();
  const isDuplicate = emotions.some((e) => e.name.trim().toLowerCase() === trimmed.toLowerCase());
  const canAdd = trimmed !== "" && !isDuplicate;

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (canAdd) onAdd();
  }

  return (
    <section
      className="t-card"
      aria-labelledby="h-emotions"
      style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%", boxSizing: "border-box" }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <h2 id="h-emotions" className="title" style={{ margin: 0 }}>
          Emocje w ocenie samopoczucia
        </h2>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Zbiór emocji, z których pacjent może wybierać podczas wieczornej oceny samopoczucia w aplikacji.
        </p>
      </div>
      <div>
        {emotions.map((e) => (
          <div className="t-row" key={e.id}>
            <Icon
              name={e.valence === "positive" ? "sentiment_satisfied" : "sentiment_dissatisfied"}
              size={20}
            />
            <span className="body" style={{ flexGrow: 1 }}>
              {e.name}
            </span>
            <span
              className="caption t-tag"
              style={
                e.valence === "positive"
                  ? { background: "var(--primary-container)", color: "var(--on-primary-container)" }
                  : { background: "var(--surface-muted)", color: "var(--text-secondary)" }
              }
            >
              {e.valence === "positive" ? "Pozytywna" : "Negatywna"}
            </span>
            <Button
              variant="text"
              size="small"
              icon="close"
              ariaLabel={`Usuń emocję ${e.name}`}
              onClick={() => onRemove(e.id)}
            >
              Usuń
            </Button>
          </div>
        ))}
        {emotions.length === 0 ? (
          <p className="body-sm" style={{ margin: "8px 0", color: "var(--text-secondary)" }}>
            Brak skonfigurowanych emocji. Dodaj pierwszą emocję poniżej.
          </p>
        ) : null}
      </div>
      <div style={{ display: "flex", gap: "12px", alignItems: "flex-end", flexWrap: "wrap" }}>
        <label className="th-field" style={{ flex: "1 1 200px" }}>
          <span className="label">Nowa emocja</span>
          <input
            className="th-input"
            placeholder="np. Wdzięczność"
            value={newName}
            onChange={(e) => onNewNameChange(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </label>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <span className="label">Wydźwięk</span>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className={cx("th-chip", newValence === "positive" && "th-chip-on")}
              onClick={() => onNewValenceChange("positive")}
            >
              <Icon name="sentiment_satisfied" size={18} />
              <span>Pozytywna</span>
            </button>
            <button
              type="button"
              className={cx("th-chip", newValence === "negative" && "th-chip-on")}
              onClick={() => onNewValenceChange("negative")}
            >
              <Icon name="sentiment_dissatisfied" size={18} />
              <span>Negatywna</span>
            </button>
          </div>
        </div>
        <Button variant="tonal" icon="add" disabled={!canAdd} onClick={onAdd}>
          Dodaj
        </Button>
      </div>
      <p className="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
        Określ nazwę emocji i wybierz, czy ma charakter pozytywny czy negatywny.
      </p>
    </section>
  );
}
