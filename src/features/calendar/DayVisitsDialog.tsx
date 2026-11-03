"use client";

import { useState, type FormEvent } from "react";
import { Button, Icon } from "@/components/ds";
import { Dialog } from "@/components/panel";
import { api } from "@/lib/api";
import type { CalendarVisit, PatientSummary } from "@/lib/api/types";
import { dayMonth } from "@/lib/format/polish";
import { localDate } from "@/lib/time";

export interface DayVisitsDialogProps {
  date: Date;
  visits: CalendarVisit[];
  patients: PatientSummary[];
  onClose: () => void;
  onVisitAdded: () => void;
}

export function DayVisitsDialog({
  date,
  visits,
  patients,
  onClose,
  onVisitAdded,
}: DayVisitsDialogProps) {
  const dateStr = localDate(date);
  const formattedDate = `${dayMonth(dateStr)} ${date.getFullYear()}`;

  // Formularz nowej lub edytowanej wizyty
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:50");
  const [visitDate, setVisitDate] = useState(dateStr);
  const [repeatWeeks, setRepeatWeeks] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Stan usuwania wizyt
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteVisit, setConfirmDeleteVisit] = useState<CalendarVisit | null>(null);
  const [deletingMode, setDeletingMode] = useState<"single" | "series" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filtrujemy pacjentów, pomijając zakończonych
  const availablePatients = patients.filter((p) => p.patient.status !== "ended");

  const resetForm = () => {
    setEditingVisitId(null);
    setSelectedPatientId("");
    setStartTime("10:00");
    setEndTime("10:50");
    setVisitDate(dateStr);
    setRepeatWeeks(0);
    setErrorMessage(null);
  };

  const handleVisitClick = (v: CalendarVisit) => {
    if (editingVisitId === v.id) {
      // Ponowne kliknięcie - powrót do trybu dodawania
      resetForm();
    } else {
      // Wypełnienie formularza właściwościami klikniętej wizyty
      setEditingVisitId(v.id);
      setSelectedPatientId(v.patientId);
      setStartTime(v.startTime);
      setEndTime(v.endTime);
      setVisitDate(v.date);
      setRepeatWeeks(0);
      setErrorMessage(null);
    }
  };

  const handleStartTimeChange = (newStart: string) => {
    setStartTime(newStart);
    // Automatycznie ustawiamy domyślny czas trwania na 50 minut
    const [h, m] = newStart.split(":").map(Number);
    if (!isNaN(h) && !isNaN(m)) {
      const totalMinutes = h * 60 + m + 50;
      const endH = Math.floor(totalMinutes / 60) % 24;
      const endM = totalMinutes % 60;
      setEndTime(
        `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`
      );
    }
  };

  const executeDeleteSingle = async (visitId: string) => {
    try {
      setDeletingId(visitId);
      setDeletingMode("single");
      setErrorMessage(null);
      await api.visits.delete(visitId);
      if (editingVisitId === visitId) {
        resetForm();
      }
      setConfirmDeleteVisit(null);
      onVisitAdded();
    } catch {
      setErrorMessage("Nie udało się usunąć wizyty. Spróbuj ponownie.");
    } finally {
      setDeletingId(null);
      setDeletingMode(null);
    }
  };

  const executeDeleteSeries = async (seriesId: string) => {
    try {
      setDeletingMode("series");
      setErrorMessage(null);
      await api.visits.deleteSeries(seriesId);
      resetForm();
      setConfirmDeleteVisit(null);
      onVisitAdded();
    } catch {
      setErrorMessage("Nie udało się usunąć serii wizyt. Spróbuj ponownie.");
    } finally {
      setDeletingMode(null);
    }
  };

  const handleTrashClick = (v: CalendarVisit) => {
    if (v.seriesId) {
      setConfirmDeleteVisit(v);
    } else {
      executeDeleteSingle(v.id);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (editingVisitId && !visitDate) {
      setErrorMessage("Wybierz datę wizyty.");
      return;
    }
    if (!selectedPatientId) {
      setErrorMessage("Wybierz pacjenta z listy.");
      return;
    }
    if (!startTime || !endTime) {
      setErrorMessage("Wypełnij godzinę początku i końca.");
      return;
    }
    if (startTime >= endTime) {
      setErrorMessage("Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia.");
      return;
    }

    try {
      setSubmitting(true);
      if (editingVisitId) {
        await api.visits.update(editingVisitId, {
          patientId: selectedPatientId,
          startTime,
          endTime,
          date: visitDate,
        });
      } else {
        await api.visits.create({
          patientId: selectedPatientId,
          date: dateStr,
          startTime,
          endTime,
          repeatEveryWeeks: repeatWeeks > 0 ? repeatWeeks : undefined,
        });
      }
      onVisitAdded();
      if (editingVisitId && visitDate !== dateStr) {
        onClose();
      } else {
        resetForm();
      }
    } catch {
      setErrorMessage(
        editingVisitId
          ? "Nie udało się zapisać zmian. Spróbuj ponownie."
          : "Nie udało się zapisać wizyty. Spróbuj ponownie."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      labelledBy={confirmDeleteVisit ? "d-confirm-title" : "d-visits-title"}
      onClose={() => {
        if (confirmDeleteVisit) {
          if (!deletingMode) setConfirmDeleteVisit(null);
        } else {
          onClose();
        }
      }}
    >
      {confirmDeleteVisit ? (
        /* Widok potwierdzenia usunięcia wizyty cyklicznej wewnątrz Dialogu */
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "14px",
                background: "var(--surface-muted)",
                color: "var(--error)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icon name="delete" size={24} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <h2 id="d-confirm-title" className="headline" style={{ margin: 0 }}>
                Usunąć wizytę cykliczną?
              </h2>
              <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                Wizyta pacjenta <strong>{confirmDeleteVisit.patientAlias}</strong> ({confirmDeleteVisit.startTime} – {confirmDeleteVisit.endTime}) jest częścią zaplanowanej serii powtarzających się spotkań.
              </p>
            </div>
          </div>

          <p className="body" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Wybierz, czy chcesz odwołać jedynie to pojedyncze spotkanie w dniu {formattedDate}, czy usunąć wszystkie wizyty z tej serii:
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              marginTop: "8px",
            }}
          >
            <Button
              variant="tonal"
              onClick={() => executeDeleteSingle(confirmDeleteVisit.id)}
              loading={deletingMode === "single"}
              disabled={Boolean(deletingMode)}
              block
            >
              Usuń 1 wizytę (tylko ten termin)
            </Button>
            <Button
              variant="destructive"
              onClick={() => executeDeleteSeries(confirmDeleteVisit.seriesId!)}
              loading={deletingMode === "series"}
              disabled={Boolean(deletingMode)}
              block
            >
              Usuń wszystkie wizyty z serii
            </Button>
            <Button
              variant="text"
              onClick={() => setConfirmDeleteVisit(null)}
              disabled={Boolean(deletingMode)}
              style={{ marginTop: "4px" }}
            >
              Wróć / Anuluj
            </Button>
          </div>
        </div>
      ) : (
        /* Domyślny widok listy i formularza */
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <h2 id="d-visits-title" className="headline" style={{ margin: 0 }}>
              Wizyty: {formattedDate}
            </h2>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              {visits.length === 1
                ? "1 zaplanowana wizyta"
                : visits.length > 1
                ? `${visits.length} zaplanowane wizyty`
                : "Brak zaplanowanych wizyt"}
            </p>
          </div>

          {/* Lista wizyt w wybranym dniu */}
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <h3 className="title-sm" style={{ margin: 0 }}>
              Zaplanowane wizyty
            </h3>
            {visits.length === 0 ? (
              <div
                style={{
                  padding: "16px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--surface-muted)",
                  textAlign: "center",
                  color: "var(--text-secondary)",
                }}
              >
                <p className="body-sm" style={{ margin: 0 }}>
                  Brak wizyt w tym dniu. Możesz dodać pierwszą poniżej.
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  maxHeight: "180px",
                  overflowY: "auto",
                }}
              >
                {visits.map((v) => {
                  const isSelected = editingVisitId === v.id;

                  return (
                    <div
                      key={v.id}
                      onClick={() => handleVisitClick(v)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleVisitClick(v);
                        }
                      }}
                      title={
                        isSelected
                          ? "Kliknij ponownie, aby wyjść z trybu edycji"
                          : "Kliknij, aby edytować tę wizytę"
                      }
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        borderRadius: "var(--radius-sm)",
                        background: isSelected ? "var(--surface)" : "var(--surface-muted)",
                        border: isSelected ? "2px solid var(--primary)" : "1px solid var(--outline)",
                        boxShadow: isSelected ? "inset 0 0 0 1px var(--primary)" : undefined,
                        cursor: "pointer",
                        transition: "all 150ms ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <Icon
                          name={isSelected ? "edit" : "schedule"}
                          size={20}
                          style={{ color: isSelected ? "var(--primary)" : undefined }}
                        />
                        <span
                          className="body-sm"
                          style={{
                            fontWeight: isSelected ? 700 : 600,
                            color: isSelected ? "var(--primary)" : undefined,
                          }}
                        >
                          {v.startTime} – {v.endTime}
                        </span>
                        {v.seriesId ? (
                          <span
                            title="Wizyta powtarzająca się (cykliczna)"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              color: "var(--text-secondary)",
                              fontSize: "12px",
                            }}
                          >
                            <Icon name="repeat" size={16} />
                          </span>
                        ) : null}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          className="t-tag"
                          style={{
                            background: "var(--primary-container)",
                            color: "var(--on-primary-container)",
                            fontWeight: 600,
                            fontSize: "13px",
                          }}
                        >
                          {v.patientAlias}
                        </span>
                        <button
                          type="button"
                          className="t-action-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTrashClick(v);
                          }}
                          disabled={deletingId === v.id || Boolean(deletingMode) || submitting}
                          aria-label={`Usuń wizytę ${v.patientAlias}`}
                          title={v.seriesId ? "Usuń wizytę (cykliczna)" : "Usuń tę wizytę"}
                          style={{
                            color: "var(--error)",
                            width: "32px",
                            height: "32px",
                          }}
                        >
                          {deletingId === v.id ? (
                            <span
                              className="th-spinner"
                              style={{ width: 14, height: 14 }}
                              aria-hidden="true"
                            />
                          ) : (
                            <Icon name="delete" size={18} />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <hr style={{ border: 0, borderTop: "1px solid var(--outline)", margin: "4px 0" }} />

          {/* Formularz dodawania lub modyfikowania wizyty */}
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 className="title-sm" style={{ margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                {editingVisitId ? (
                  <>
                    <Icon name="edit" size={18} style={{ color: "var(--primary)" }} />
                    <span>Modyfikuj wizytę</span>
                  </>
                ) : (
                  <span>Dodaj wizytę</span>
                )}
              </h3>
              {editingVisitId ? (
                <Button variant="text" size="small" onClick={resetForm}>
                  Anuluj edycję
                </Button>
              ) : null}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label className="th-field">
                <span className="caption" style={{ color: "var(--text-secondary)" }}>
                  Wybór pacjenta
                </span>
                <select
                  className="th-input"
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  required
                >
                  <option value="">Wybierz pacjenta...</option>
                  {availablePatients.map((p) => (
                    <option key={p.patient.id} value={p.patient.id}>
                      {p.patient.alias} ({p.patient.status === "active" ? "W terapii" : "Oczekujący"})
                    </option>
                  ))}
                </select>
              </label>

              {editingVisitId ? (
                <>
                  <label className="th-field">
                    <span className="caption" style={{ color: "var(--text-secondary)" }}>
                      Data wizyty
                    </span>
                    <input
                      type="date"
                      className="th-input"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      required
                    />
                  </label>
                  {visitDate && /^\d{4}-\d{2}-\d{2}$/.test(visitDate) && visitDate !== dateStr ? (
                    <span
                      className="caption"
                      style={{
                        color: "var(--primary)",
                        marginTop: "-4px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontWeight: 500,
                      }}
                    >
                      <Icon name="event" size={16} />
                      Wizyta zostanie przeniesiona z {dayMonth(dateStr)} na {dayMonth(visitDate)} {visitDate.slice(0, 4)}.
                    </span>
                  ) : null}
                </>
              ) : null}

              <div style={{ display: "flex", gap: "12px" }}>
                <label className="th-field" style={{ flex: 1 }}>
                  <span className="caption" style={{ color: "var(--text-secondary)" }}>
                    Godzina początku
                  </span>
                  <input
                    type="time"
                    className="th-input"
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    required
                  />
                </label>

                <label className="th-field" style={{ flex: 1 }}>
                  <span className="caption" style={{ color: "var(--text-secondary)" }}>
                    Godzina końca
                  </span>
                  <input
                    type="time"
                    className="th-input"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </label>
              </div>

              {/* Opcja powtarzania wizyt co 1/2/3/4 tygodnie (tylko przy dodawaniu nowej wizyty) */}
              {!editingVisitId ? (
                <>
                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <label className="th-field" style={{ flex: 1 }}>
                      <span className="caption" style={{ color: "var(--text-secondary)" }}>
                        Powtarzanie wizyty
                      </span>
                      <select
                        className="th-input"
                        value={repeatWeeks}
                        onChange={(e) => setRepeatWeeks(Number(e.target.value))}
                      >
                        <option value="0">Brak (jednorazowo)</option>
                        <option value="1">Co 1 tydzień</option>
                        <option value="2">Co 2 tygodnie</option>
                        <option value="3">Co 3 tygodnie</option>
                        <option value="4">Co 4 tygodnie</option>
                      </select>
                    </label>
                  </div>

                  {repeatWeeks > 0 ? (
                    <span
                      className="caption"
                      style={{ color: "var(--text-secondary)", marginTop: "-4px" }}
                    >
                      Wizyta będzie powtarzać się co {repeatWeeks === 1 ? "1 tydzień" : `${repeatWeeks} tygodnie`} bezterminowo. Każdą wizytę można w razie potrzeby zmodyfikować lub usunąć osobno.
                    </span>
                  ) : null}
                </>
              ) : null}

              {errorMessage ? (
                <p className="caption" style={{ color: "var(--error)", margin: 0 }}>
                  {errorMessage}
                </p>
              ) : null}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                justifyContent: "flex-end",
                marginTop: "4px",
              }}
            >
              <Button variant="text" onClick={onClose} disabled={submitting}>
                Zamknij
              </Button>
              <Button
                variant="filled"
                type="submit"
                loading={submitting}
                icon={editingVisitId ? "check" : "add"}
              >
                {editingVisitId ? "Zapisz zmiany" : "Dodaj wizytę"}
              </Button>
            </div>
          </form>
        </>
      )}
    </Dialog>
  );
}
