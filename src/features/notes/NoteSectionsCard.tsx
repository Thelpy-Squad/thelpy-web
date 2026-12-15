"use client";

import type { KeyboardEvent } from "react";
import { Button, Icon } from "@/components/ds";
import { CUSTOM_SECTION_ICON, MAX_NOTE_SECTIONS } from "@/lib/catalog/noteSections";
import type { NoteSectionConfig } from "@/lib/api/types";

export interface NoteSectionsCardProps {
  sections: NoteSectionConfig[];
  newTitle: string;
  onNewTitleChange: (v: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

/** "Sekcje notesu" card (T04 a). */
export function NoteSectionsCard({ sections, newTitle, onNewTitleChange, onAdd, onRemove }: NoteSectionsCardProps) {
  const canAdd = newTitle.trim() !== "" && sections.length < MAX_NOTE_SECTIONS;

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (canAdd) onAdd();
  }

  return (
    <section
      className="t-card"
      aria-labelledby="h-notes"
      style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%", boxSizing: "border-box" }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <h2 id="h-notes" className="title" style={{ margin: 0 }}>
          Sekcje notesu
        </h2>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Podpowiedzi, o czym pacjent może pisać. Treści notesu nie widzisz.
        </p>
      </div>
      <div>
        {sections.map((s) => (
          <div className="t-row" key={s.id}>
            <Icon name={CUSTOM_SECTION_ICON} size={20} />
            <span className="body" style={{ flexGrow: 1 }}>
              {s.title}
            </span>
            {s.kind === "default" ? (
              <span className="caption t-tag">Domyślna</span>
            ) : (
              <span
                className="caption t-tag"
                style={{ background: "var(--primary-container)", color: "var(--on-primary-container)" }}
              >
                Własna
              </span>
            )}
            <Button
              variant="text"
              size="small"
              icon="close"
              ariaLabel={`Usuń sekcję ${s.title}`}
              onClick={() => onRemove(s.id)}
            >
              Usuń
            </Button>
          </div>
        ))}
        {sections.length === 0 ? (
          <p className="body-sm" style={{ margin: "8px 0", color: "var(--text-secondary)" }}>
            Brak skonfigurowanych sekcji notesu. Dodaj pierwszą sekcję poniżej.
          </p>
        ) : null}
      </div>
      <div style={{ display: "flex", gap: "8px", alignItems: "flex-end", flexWrap: "wrap" }}>
        <label className="th-field" style={{ flex: "1 1 200px" }}>
          <span className="label">Nowa sekcja</span>
          <input
            className="th-input"
            placeholder="np. Sytuacje, kiedy udało się odmówić"
            value={newTitle}
            onChange={(e) => onNewTitleChange(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </label>
        <Button variant="tonal" icon="add" disabled={!canAdd} onClick={onAdd}>
          Dodaj
        </Button>
      </div>
      <p className="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
        Maksymalnie 6 sekcji.
      </p>
    </section>
  );
}
