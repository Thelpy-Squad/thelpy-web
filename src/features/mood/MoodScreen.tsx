"use client";

import { useState } from "react";
import { Button } from "@/components/ds";
import { PatientHeader, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import type { EmotionValence, PatientEmotion } from "@/lib/api/types";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { EmotionsCard } from "./EmotionsCard";

export function MoodScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const { data: emotions, error, loading, reload } = useApi(() => api.config.getEmotions(id), [id]);

  if (loading && !emotions) return <ScreenLoading />;
  if (error || !emotions) return <ScreenError onRetry={reload} />;

  return <MoodContent key={emotions.map((e) => `${e.id}-${e.name}-${e.valence}`).join(",")} initialEmotions={emotions} patientId={id} onReload={reload} />;
}

function slugifyEmotion(text: string): string {
  const polishMap: Record<string, string> = {
    ą: "a",
    ć: "c",
    ę: "e",
    ł: "l",
    ń: "n",
    ó: "o",
    ś: "s",
    ź: "z",
    ż: "z",
  };
  return text
    .toLowerCase()
    .split("")
    .map((ch) => polishMap[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function MoodContent({
  initialEmotions,
  patientId,
  onReload,
}: {
  initialEmotions: PatientEmotion[];
  patientId: string;
  onReload: () => void;
}) {
  const { show } = useSnackbar();
  const [emotions, setEmotions] = useState<PatientEmotion[]>(initialEmotions);
  const [newName, setNewName] = useState("");
  const [newValence, setNewValence] = useState<EmotionValence>("positive");
  const [saving, setSaving] = useState(false);

  const hasChanges =
    emotions.length !== initialEmotions.length ||
    emotions.some(
      (e, i) =>
        e.id !== initialEmotions[i]?.id ||
        e.name !== initialEmotions[i]?.name ||
        e.valence !== initialEmotions[i]?.valence,
    );

  function addEmotion() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const isDuplicate = emotions.some((e) => e.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (isDuplicate) return;

    const baseKey = slugifyEmotion(trimmed) || "emotion";
    let key = baseKey;
    let counter = 1;
    while (emotions.some((e) => e.key === key)) {
      key = `${baseKey}-${counter}`;
      counter++;
    }

    const newEmotion: PatientEmotion = {
      id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      key,
      name: trimmed,
      valence: newValence,
      sortOrder: emotions.length,
    };
    setEmotions([...emotions, newEmotion]);
    setNewName("");
  }

  function removeEmotion(id: string) {
    setEmotions(emotions.filter((e) => e.id !== id));
  }

  async function save() {
    setSaving(true);
    try {
      await api.config.saveEmotions(patientId, emotions);
      show("Zapisano zmiany");
      onReload();
    } catch {
      show("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setSaving(false);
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
        gap: "24px",
      }}
    >
      <PatientHeader tab="mood" />
      <section style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
        <EmotionsCard
          emotions={emotions}
          newName={newName}
          newValence={newValence}
          onNewNameChange={setNewName}
          onNewValenceChange={setNewValence}
          onAdd={addEmotion}
          onRemove={removeEmotion}
        />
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
    </main>
  );
}
