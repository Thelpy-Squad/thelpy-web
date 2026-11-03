"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  format,
} from "date-fns";
import { Button, Icon } from "@/components/ds";
import { ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import { now } from "@/lib/clock";
import { useApi } from "@/lib/hooks/useApi";
import { localDate } from "@/lib/time";
import { DayVisitsDialog } from "./DayVisitsDialog";

const MONTH_NAMES = [
  "Styczeń",
  "Luty",
  "Marzec",
  "Kwiecień",
  "Maj",
  "Czerwiec",
  "Lipiec",
  "Sierpień",
  "Wrzesień",
  "Październik",
  "Listopad",
  "Grudzień",
];

const WEEKDAYS = [
  "Poniedziałek",
  "Wtorek",
  "Środa",
  "Czwartek",
  "Piątek",
  "Sobota",
  "Niedziela",
];

export function CalendarScreen() {
  const todayDate = useMemo(() => now(), []);
  const [currentDate, setCurrentDate] = useState<Date>(() => now());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const currentYear = currentDate.getFullYear();
  const currentMonthIndex = currentDate.getMonth();
  const currentMonthKey = `${currentYear}-${String(currentMonthIndex + 1).padStart(2, "0")}`;

  const { data, error, loading, reload } = useApi(async () => {
    const [patients, visits] = await Promise.all([
      api.patients.list(),
      api.visits.list(currentMonthKey),
    ]);
    return { patients, visits };
  }, [currentMonthKey]);

  // Stan małego kalendarza (popovera) wyboru miesiąca i roku
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => currentDate.getFullYear());
  const pickerRef = useRef<HTMLDivElement>(null);


  // Zamykanie popovera po kliknięciu na zewnątrz lub naciśnięciu Escape
  useEffect(() => {
    if (!isPickerOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsPickerOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsPickerOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPickerOpen]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentDate]);

  const weeksCount = Math.ceil(calendarDays.length / 7);

  const handlePrevMonth = () => {
    setCurrentDate((d) => subMonths(d, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate((d) => addMonths(d, 1));
  };

  if (loading && !data) return <ScreenLoading />;
  if (error || !data) return <ScreenError onRetry={reload} />;

  const visits = data.visits ?? [];

  return (
    <main
      style={{
        height: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "32px 40px",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <h1 className="display" style={{ margin: 0 }}>
            Kalendarz wizyt
          </h1>
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {MONTH_NAMES[currentMonthIndex]} {currentYear}
          </p>
        </div>

        {/* Przyciski nawigacji w prawym górnym rogu */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "nowrap",
            position: "relative",
          }}
        >
          <Button
            variant="tonal"
            size="small"
            onClick={() => {
              const today = now();
              setCurrentDate(today);
              setPickerYear(today.getFullYear());
            }}
            disabled={isSameMonth(currentDate, todayDate)}
            ariaLabel="Przejdź do bieżącego miesiąca"
          >
            Dzisiaj
          </Button>

          <button
            type="button"
            className="t-action-icon"
            onClick={handlePrevMonth}
            aria-label="Poprzedni miesiąc"
            title="Poprzedni miesiąc"
          >
            <Icon name="chevron_left" size={24} />
          </button>

          <button
            type="button"
            onClick={() => {
              setPickerYear(currentYear);
              setIsPickerOpen((v) => !v);
            }}
            aria-expanded={isPickerOpen}
            aria-label="Wybierz miesiąc i rok"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              height: "36px",
              padding: "0 10px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid",
              borderColor: isPickerOpen ? "var(--primary)" : "var(--outline)",
              background: isPickerOpen ? "var(--surface-muted)" : "var(--surface)",
              boxShadow: isPickerOpen ? "0 0 0 1px var(--primary)" : undefined,
              color: "var(--text-primary)",
              cursor: "pointer",
              fontSize: "13.5px",
              fontWeight: 600,
              whiteSpace: "nowrap",
              userSelect: "none",
              width: "auto",
              minWidth: "155px",
              transition: "border-color 150ms ease, background-color 150ms ease",
            }}
          >
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <Icon name="calendar_month" size={16} style={{ color: "var(--primary)" }} />
              <span>
                {MONTH_NAMES[currentMonthIndex]} {currentYear}
              </span>
            </div>
            <Icon
              name={isPickerOpen ? "expand_less" : "expand_more"}
              size={16}
              style={{ color: "var(--text-secondary)" }}
            />
          </button>

          <button
            type="button"
            className="t-action-icon"
            onClick={handleNextMonth}
            aria-label="Następny miesiąc"
            title="Następny miesiąc"
          >
            <Icon name="chevron_right" size={24} />
          </button>

          {/* Mały kalendarz / Popover wyboru roku i miesięcy */}
          {isPickerOpen && (
            <div
              ref={pickerRef}
              role="dialog"
              aria-label="Wybór miesiąca i roku"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                zIndex: 50,
                width: "320px",
                background: "var(--surface)",
                border: "1px solid var(--outline)",
                borderRadius: "var(--radius-md)",
                boxShadow:
                  "0 12px 32px rgba(18, 24, 22, 0.15), 0 2px 8px rgba(18, 24, 22, 0.08)",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {/* Nagłówek popovera: przełącznik roku */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "12px",
                }}
              >
                <button
                  type="button"
                  className="t-action-icon"
                  style={{ width: "32px", height: "32px" }}
                  onClick={() => setPickerYear((y) => y - 1)}
                  aria-label="Poprzedni rok"
                  title="Poprzedni rok"
                >
                  <Icon name="chevron_left" size={20} />
                </button>

                <span
                  style={{
                    fontWeight: 700,
                    fontSize: "16px",
                    minWidth: "52px",
                    textAlign: "center",
                  }}
                >
                  {pickerYear}
                </span>

                <button
                  type="button"
                  className="t-action-icon"
                  style={{ width: "32px", height: "32px" }}
                  onClick={() => setPickerYear((y) => y + 1)}
                  aria-label="Następny rok"
                  title="Następny rok"
                >
                  <Icon name="chevron_right" size={20} />
                </button>
              </div>

              {/* Siatka 12 miesięcy */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "8px",
                }}
              >
                {MONTH_NAMES.map((monthName, idx) => {
                  const isSelected =
                    pickerYear === currentYear && idx === currentMonthIndex;
                  const isTodayMonth =
                    pickerYear === todayDate.getFullYear() &&
                    idx === todayDate.getMonth();

                  return (
                    <button
                      key={monthName}
                      type="button"
                      onClick={() => {
                        setCurrentDate(new Date(pickerYear, idx, 1));
                        setIsPickerOpen(false);
                      }}
                      style={{
                        padding: "10px 6px",
                        borderRadius: "var(--radius-sm)",
                        fontSize: "13px",
                        fontWeight: isSelected ? 700 : isTodayMonth ? 600 : 500,
                        background: isSelected
                          ? "var(--primary)"
                          : isTodayMonth
                          ? "var(--surface-muted)"
                          : "transparent",
                        color: isSelected
                          ? "var(--on-primary)"
                          : isTodayMonth
                          ? "var(--primary)"
                          : "var(--text-primary)",
                        border: isSelected
                          ? "1px solid var(--primary)"
                          : isTodayMonth
                          ? "1px solid var(--primary)"
                          : "1px solid var(--outline)",
                        cursor: "pointer",
                        textAlign: "center",
                        transition: "all 120ms ease",
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background =
                            "var(--surface-muted)";
                          e.currentTarget.style.borderColor =
                            "var(--outline-strong)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = isTodayMonth
                            ? "var(--surface-muted)"
                            : "transparent";
                          e.currentTarget.style.borderColor = isTodayMonth
                            ? "var(--primary)"
                            : "var(--outline)";
                        }
                      }}
                    >
                      {monthName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Główny kontener kalendarza zajmujący całą wysokość */}
      <section
        className="t-card"
        aria-label="Kalendarz miesięczny"
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          padding: "20px",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* Nagłówki dni tygodnia */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: "8px",
            paddingBottom: "12px",
            borderBottom: "1px solid var(--outline)",
            textAlign: "center",
          }}
        >
          {WEEKDAYS.map((name) => (
            <div
              key={name}
              className="label"
              style={{ color: "var(--text-secondary)", fontWeight: 600 }}
            >
              {name}
            </div>
          ))}
        </div>

        {/* Siatka dni miesiąca */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gridTemplateRows: `repeat(${weeksCount}, minmax(0, 1fr))`,
            gap: "8px",
            paddingTop: "12px",
          }}
        >
          {calendarDays.map((day) => {
            const isCurrMonth = isSameMonth(day, currentDate);
            const isCurrentToday = isSameDay(day, todayDate);
            const dateStr = localDate(day);
            const dayVisits = visits.filter((v) => v.date === dateStr);

            return (
              <div
                key={day.toISOString()}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedDay(day)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedDay(day);
                  }
                }}
                style={{
                  border: "1px solid var(--outline)",
                  borderRadius: "var(--radius-sm)",
                  padding: "8px 10px",
                  background: isCurrMonth ? "var(--surface)" : "var(--surface-muted)",
                  opacity: isCurrMonth ? 1 : 0.45,
                  display: "flex",
                  flexDirection: "column",
                  minHeight: 0,
                  boxSizing: "border-box",
                  overflow: "hidden",
                  cursor: "pointer",
                  userSelect: "none",
                  transition: "background-color 150ms ease, border-color 150ms ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={
                      isCurrentToday
                        ? {
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "28px",
                            height: "28px",
                            borderRadius: "var(--radius-full)",
                            background: "var(--primary)",
                            color: "var(--on-primary)",
                            fontWeight: 600,
                            fontSize: "13px",
                          }
                        : {
                            fontSize: "14px",
                            lineHeight: "20px",
                            fontWeight: isCurrMonth ? 500 : 400,
                            color: isCurrMonth
                              ? "var(--text-primary)"
                              : "var(--text-secondary)",
                          }
                    }
                  >
                    {format(day, "d")}
                  </span>
                </div>

                {/* Kafelki wizyt - jedynie z nazwą pacjenta */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    marginTop: "6px",
                    overflowY: "auto",
                    flex: 1,
                  }}
                >
                  {dayVisits.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        padding: "2px 8px",
                        borderRadius: "var(--radius-sm)",
                        background: "var(--primary-container)",
                        color: "var(--on-primary-container)",
                        fontSize: "12px",
                        lineHeight: "18px",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        maxWidth: "100%",
                      }}
                      title={v.patientAlias}
                    >
                      {v.patientAlias}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Okienko modalne dnia ze szczegółami i dodawaniem wizyt */}
      {selectedDay ? (
        <DayVisitsDialog
          date={selectedDay}
          visits={visits.filter((v) => v.date === localDate(selectedDay))}
          patients={data.patients}
          onClose={() => setSelectedDay(null)}
          onVisitAdded={() => {
            reload();
          }}
        />
      ) : null}
    </main>
  );
}
