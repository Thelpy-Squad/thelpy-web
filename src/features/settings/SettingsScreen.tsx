"use client";

import { useMemo, useState } from "react";
import { Button, Icon } from "@/components/ds";
import { ScreenLoading, useSnackbar } from "@/components/panel";
import type { Therapist } from "@/lib/api/types";
import { useSession } from "@/lib/auth/AuthProvider";

interface SettingsFormState {
  title: string;
  firstName: string;
  lastName: string;
  center: string;
}

function cleanInitial(val: string | null | undefined): string {
  const trimmed = val?.trim() ?? "";
  return trimmed.toLowerCase() === "brak" ? "" : trimmed;
}

function extractInitialValues(therapist: Therapist): SettingsFormState {
  let title = cleanInitial(therapist.title);
  let firstName = cleanInitial(therapist.firstName);
  let lastName = cleanInitial(therapist.lastName);

  if (!firstName && !lastName && therapist.name) {
    const parts = therapist.name.trim().split(/\s+/);
    const knownTitles = ["dr", "mgr", "lek.", "lek. med.", "prof.", "dr hab."];
    if (parts.length >= 2 && knownTitles.includes(parts[0].toLowerCase())) {
      title = parts[0];
      firstName = parts[1];
      lastName = parts.slice(2).join(" ");
    } else if (parts.length >= 2) {
      firstName = parts[0];
      lastName = parts.slice(1).join(" ");
    } else {
      firstName = parts[0] ?? "";
    }
  }

  const center = cleanInitial(therapist.center);

  return {
    title: cleanInitial(title),
    firstName: cleanInitial(firstName),
    lastName: cleanInitial(lastName),
    center,
  };
}

export function SettingsScreen() {
  const { therapist, updateProfile } = useSession();

  if (!therapist) {
    return <ScreenLoading />;
  }

  return (
    <SettingsForm
      key={`${therapist.id}-${therapist.name}-${therapist.center}`}
      therapist={therapist}
      onSave={updateProfile}
    />
  );
}

function SettingsForm({
  therapist,
  onSave,
}: {
  therapist: Therapist;
  onSave: (input: { firstName: string; lastName: string; title?: string; center?: string }) => Promise<Therapist>;
}) {
  const { show } = useSnackbar();
  const initial = useMemo(() => extractInitialValues(therapist), [therapist]);

  const [form, setForm] = useState<SettingsFormState>(initial);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isDirty =
    form.title !== initial.title ||
    form.firstName !== initial.firstName ||
    form.lastName !== initial.lastName ||
    form.center !== initial.center;

  const isValid = form.firstName.trim().length > 0 && form.lastName.trim().length > 0;
  const canSubmit = isDirty && isValid && !saving;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setSaving(true);
    setErrorMessage(null);
    try {
      await onSave({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        title: form.title.trim(),
        center: form.center.trim(),
      });
      show("Zapisano zmiany w danych konta.");
    } catch {
      setErrorMessage("Nie udało się zapisać zmian. Spróbuj ponownie za chwilę.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main
      style={{
        flex: 1,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "32px 40px",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
      }}
    >
      <header style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <h1 className="display" style={{ margin: 0 }}>
          Ustawienia
        </h1>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Zarządzaj swoimi danymi osobowymi oraz informacjami o ośrodku
        </p>
      </header>

      {errorMessage && (
        <div
          role="alert"
          style={{
            padding: "12px 16px",
            borderRadius: "12px",
            background: "color-mix(in srgb, var(--error) 10%, transparent)",
            border: "1px solid var(--error)",
            color: "var(--error)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <Icon name="error" size={20} />
          <span className="body-sm" style={{ flex: 1, color: "var(--text-primary)" }}>
            {errorMessage}
          </span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            style={{
              background: "transparent",
              border: 0,
              color: "var(--text-secondary)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
            }}
            aria-label="Zamknij"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "24px" }}>
        <section
          className="t-card"
          aria-label="Dane terapeuty"
          style={{ width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "20px" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "var(--surface-muted)",
                color: "var(--primary)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="badge" size={24} />
            </div>
            <div>
              <h2 className="title" style={{ margin: 0, fontSize: "18px" }}>
                Konto terapeuty
              </h2>
              <span className="caption" style={{ color: "var(--text-secondary)" }}>
                Dane identyfikacyjne terapeuty
              </span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 2fr", gap: "16px" }}>
            <label className="th-field">
              <span className="label">Tytuł</span>
              <input
                className="th-input"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Brak"
              />
              <span className="caption" style={{ color: "var(--text-secondary)" }}>
                Zawodowy lub naukowy (np. dr, mgr)
              </span>
            </label>

            <label className="th-field">
              <span className="label">Imię *</span>
              <input
                className="th-input"
                value={form.firstName}
                required
                onChange={(e) => setForm((prev) => ({ ...prev, firstName: e.target.value }))}
                placeholder="Brak"
              />
            </label>

            <label className="th-field">
              <span className="label">Nazwisko *</span>
              <input
                className="th-input"
                value={form.lastName}
                required
                onChange={(e) => setForm((prev) => ({ ...prev, lastName: e.target.value }))}
                placeholder="Brak"
              />
            </label>
          </div>

          <label className="th-field">
            <span className="label">Ośrodek</span>
            <input
              className="th-input"
              value={form.center}
              onChange={(e) => setForm((prev) => ({ ...prev, center: e.target.value }))}
              placeholder="Brak"
            />
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              Nazwa placówki lub gabinetu terapeuty
            </span>
          </label>
        </section>

        <section
          className="t-card"
          aria-label="Dane logowania"
          style={{ width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "16px" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "var(--surface-muted)",
                color: "var(--primary)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="mail" size={24} />
            </div>
            <div>
              <h2 className="title" style={{ margin: 0, fontSize: "18px" }}>
                Dane logowania
              </h2>
              <span className="caption" style={{ color: "var(--text-secondary)" }}>
                Informacje powiązane z Twoim kontem
              </span>
            </div>
          </div>

          <label className="th-field">
            <span className="label">Adres e-mail konta</span>
            <input className="th-input" value={therapist.email?.trim() || ""} disabled readOnly placeholder="Brak" />
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              Adres e-mail jest Twoim unikalnym loginem do panelu Thelpy i nie może być zmieniony bezpośrednio w tym formularzu.
            </span>
          </label>
        </section>

        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "12px" }}>
          {isDirty && (
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              Masz niezapisane zmiany
            </span>
          )}
          <Button variant="filled" type="submit" disabled={!canSubmit}>
            {saving ? "Zapisywanie..." : "Zapisz zmiany"}
          </Button>
        </div>
      </form>
    </main>
  );
}
