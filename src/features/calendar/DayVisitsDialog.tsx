"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button, Icon } from "@/components/ds";
import { Dialog } from "@/components/panel";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api/errors";
import type { CalendarVisit, PatientSummary } from "@/lib/api/types";
import { timesOverlap } from "@/lib/calendar/conflicts";
import { dayMonth } from "@/lib/format/polish";
import { localDate } from "@/lib/time";
import { formatTime, fromMinutes, parseTime, toMinutes, validateVisitTimes } from "@/lib/timeOfDay";

export interface DayVisitsDialogProps {
  date: Date;
  visits: CalendarVisit[];
  patients: PatientSummary[];
  onClose: () => void;
  onVisitsChange: () => void;
}

export function DayVisitsDialog({
  date,
  visits,
  patients,
  onClose,
  onVisitsChange,
}: DayVisitsDialogProps) {
  const dateStr = localDate(date);
  const formattedDate = `${dayMonth(dateStr)} ${date.getFullYear()}`;

  const mainContentRef = useRef<HTMLDivElement>(null);
  const [recordedHeight, setRecordedHeight] = useState<number | null>(null);

  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:50");
  const [visitDate, setVisitDate] = useState(dateStr);
  const [repeatWeeks, setRepeatWeeks] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteVisit, setConfirmDeleteVisit] = useState<CalendarVisit | null>(null);
  const [deletingMode, setDeletingMode] = useState<"single" | "series" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const availablePatients = patients.filter((p) => p.patient.status !== "ended");
  const displayPatients = editingVisitId
    ? patients.filter(
        (p) => p.patient.status !== "ended" || p.patient.id === selectedPatientId
      )
    : availablePatients;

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
      resetForm();
    } else {
      setEditingVisitId(v.id);
      setSelectedPatientId(v.patientId);
      setStartTime(formatTime(v.startTime));
      setEndTime(formatTime(v.endTime));
      setVisitDate(v.date);
      setRepeatWeeks(0);
      setErrorMessage(null);
    }
  };

  const handleStartTimeChange = (newStart: string) => {
    setStartTime(newStart);
    const parsed = parseTime(newStart);
    if (parsed) {
      const end = fromMinutes(toMinutes(parsed) + 50);
      setEndTime(formatTime(end));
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
      setRecordedHeight(null);
      onVisitsChange();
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
      setRecordedHeight(null);
      onVisitsChange();
    } catch {
      setErrorMessage("Nie udało się usunąć serii wizyt. Spróbuj ponownie.");
    } finally {
      setDeletingMode(null);
    }
  };

  const handleTrashClick = (v: CalendarVisit) => {
    if (v.seriesId) {
      if (mainContentRef.current) {
        const h = mainContentRef.current.getBoundingClientRect().height;
        if (h) setRecordedHeight(Math.round(h));
      }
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
    const parsedStart = parseTime(startTime);
    const parsedEnd = parseTime(endTime);
    if (!parsedStart || !parsedEnd) {
      setErrorMessage("Wypełnij godzinę początku i końca w poprawnym formacie (GG:MM).");
      return;
    }
    const timeValidation = validateVisitTimes(parsedStart, parsedEnd);
    if (!timeValidation.valid) {
      setErrorMessage(timeValidation.error ?? "Nieprawidłowy zakres godzin.");
      return;
    }

    const targetDate = editingVisitId ? visitDate : dateStr;
    if (repeatWeeks === 0) {
      const conflict = visits.find((v) => {
        if (editingVisitId && v.id === editingVisitId) return false;
        if (v.date !== targetDate) return false;
        return timesOverlap(parsedStart, parsedEnd, v.startTime, v.endTime);
      });
      if (conflict) {
        setErrorMessage(
          `W tym terminie odbywa się już wizyta pacjenta ${conflict.patientAlias} (${formatTime(conflict.startTime)} – ${formatTime(conflict.endTime)}).`
        );
        return;
      }
    }

    try {
      setSubmitting(true);
      if (editingVisitId) {
        await api.visits.update(editingVisitId, {
          patientId: selectedPatientId,
          startTime: parsedStart,
          endTime: parsedEnd,
          date: visitDate,
        });
      } else {
        await api.visits.create({
          patientId: selectedPatientId,
          date: dateStr,
          startTime: parsedStart,
          endTime: parsedEnd,
          repeatEveryWeeks: repeatWeeks > 0 ? repeatWeeks : undefined,
        });
      }
      onVisitsChange();
      if (editingVisitId && visitDate !== dateStr) {
        onClose();
      } else {
        resetForm();
      }
    } catch (err) {
      if (err instanceof ApiError && err.message) {
        setErrorMessage(err.message);
      } else if (err instanceof Error && err.message) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          editingVisitId
            ? "Nie udało się zapisać zmian. Spróbuj ponownie."
            : "Nie udało się zapisać wizyty. Spróbuj ponownie."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      labelledBy={confirmDeleteVisit ? "d-confirm-title" : "d-visits-title"}
      onClose={() => {
        if (deletingMode) return;
        if (confirmDeleteVisit) {
          setConfirmDeleteVisit(null);
          setRecordedHeight(null);
        }
        onClose();
      }}
      closeOnScrimClick
    >
      {confirmDeleteVisit ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            minHeight: recordedHeight ? `${recordedHeight}px` : "520px",
            gap: "24px",
            width: "100%",
            boxSizing: "border-box",
            padding: "20px 0",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "18px",
              background: "var(--surface-muted)",
              color: "var(--error)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Icon name="delete" size={28} />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
              maxWidth: "440px",
            }}
          >
            <h2 id="d-confirm-title" className="headline" style={{ margin: 0 }}>
              Usunąć wizytę cykliczną?
            </h2>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Wizyta pacjenta <strong>{confirmDeleteVisit.patientAlias}</strong> (
              {formatTime(confirmDeleteVisit.startTime)} – {formatTime(confirmDeleteVisit.endTime)}) jest częścią zaplanowanej serii powtarzających się spotkań.
            </p>
            <p className="body-sm" style={{ margin: "4px 0 0", color: "var(--text-secondary)" }}>
              Wybierz, czy chcesz odwołać jedynie to pojedyncze spotkanie w dniu {formattedDate}, czy usunąć wszystkie wizyty z tej serii:
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              width: "100%",
              maxWidth: "340px",
              marginTop: "4px",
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
              onClick={() => {
                setConfirmDeleteVisit(null);
                setRecordedHeight(null);
              }}
              disabled={Boolean(deletingMode)}
              style={{ marginTop: "4px" }}
            >
              Anuluj
            </Button>
          </div>
        </div>
      ) : (
        <div
          ref={mainContentRef}
          style={{ display: "flex", flexDirection: "column", gap: "20px" }}
        >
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
                        border: "1px solid " + (isSelected ? "var(--primary)" : "var(--outline)"),
                        boxShadow: isSelected ? "0 0 0 1px var(--primary)" : "none",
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
                          {formatTime(v.startTime)} – {formatTime(v.endTime)}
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
                          className="t-action-icon t-action-icon-danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTrashClick(v);
                          }}
                          disabled={deletingId === v.id || Boolean(deletingMode) || submitting}
                          aria-label={`Usuń wizytę ${v.patientAlias}`}
                          title={v.seriesId ? "Usuń wizytę (cykliczna)" : "Usuń tę wizytę"}
                          style={{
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

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                height: "36px",
                minHeight: "36px",
              }}
            >
              <h3 className="title-sm" style={{ margin: 0 }}>
                {editingVisitId ? "Modyfikuj wizytę" : "Dodaj wizytę"}
              </h3>
              {editingVisitId ? (
                <Button
                  variant="text"
                  size="small"
                  onClick={resetForm}
                  style={{
                    height: "32px",
                    minHeight: "32px",
                    padding: "0 10px",
                    fontSize: "13px",
                  }}
                >
                  Anuluj edycję
                </Button>
              ) : null}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label className="th-field">
                <span className="caption" style={{ color: "var(--text-secondary)" }}>
                  Pacjent
                </span>
                <select
                  className="th-input"
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  required
                  disabled={Boolean(editingVisitId)}
                  title={
                    editingVisitId
                      ? "Pacjent przypisany do wizyty nie może być zmieniony w trybie edycji"
                      : undefined
                  }
                  style={{ height: "48px" }}
                >
                  <option value="">Wybierz pacjenta...</option>
                  {displayPatients.map((p) => (
                    <option key={p.patient.id} value={p.patient.id}>
                      {p.patient.alias} ({p.patient.status === "active" ? "W terapii" : "Oczekujący"})
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ display: "flex", gap: "12px" }}>
                <label className="th-field" style={{ flex: 1 }}>
                  <span className="caption" style={{ color: "var(--text-secondary)" }}>
                    Od
                  </span>
                  <input
                    type="time"
                    className="th-input"
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    required
                    min="06:00"
                    max="22:00"
                    step="300"
                    style={{ height: "48px" }}
                  />
                </label>

                <label className="th-field" style={{ flex: 1 }}>
                  <span className="caption" style={{ color: "var(--text-secondary)" }}>
                    Do
                  </span>
                  <input
                    type="time"
                    className="th-input"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                    min={startTime || "06:00"}
                    max="23:00"
                    step="300"
                    style={{ height: "48px" }}
                  />
                </label>
              </div>

              {editingVisitId ? (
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
                    style={{ height: "48px" }}
                  />
                  {visitDate && /^\d{4}-\d{2}-\d{2}$/.test(visitDate) && visitDate !== dateStr ? (
                    <span
                      className="caption"
                      style={{
                        color: "var(--primary)",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontWeight: 500,
                        marginTop: "2px",
                      }}
                    >
                      <Icon name="event" size={16} />
                      Wizyta zostanie przeniesiona z {dayMonth(dateStr)} na {dayMonth(visitDate)} {visitDate.slice(0, 4)}.
                    </span>
                  ) : null}
                </label>
              ) : (
                <label className="th-field">
                  <span className="caption" style={{ color: "var(--text-secondary)" }}>
                    Powtarzanie wizyty
                  </span>
                  <select
                    className="th-input"
                    value={repeatWeeks}
                    onChange={(e) => setRepeatWeeks(Number(e.target.value))}
                    style={{ height: "48px" }}
                  >
                    <option value="0">Wizyta jednorazowa</option>
                    <option value="1">Co tydzień</option>
                    <option value="2">Co 2 tygodnie</option>
                    <option value="3">Co 3 tygodnie</option>
                    <option value="4">Co 4 tygodnie</option>
                  </select>
                </label>
              )}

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
        </div>
      )}
    </Dialog>
  );
}
