"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ds";
import { ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import type { CalendarVisit, ISODate } from "@/lib/api/types";
import { now } from "@/lib/clock";
import { formatHeaderDate } from "@/lib/format";
import { plural } from "@/lib/format/polish";
import { useApi } from "@/lib/hooks/useApi";
import { localDate } from "@/lib/time";
import { DayScheduleCard } from "./DayScheduleCard";
import { PatientWeekSummary } from "./PatientWeekSummary";

export function HomeScreen() {
  const at = useMemo(() => now(), []);
  const today = useMemo(() => localDate(at), [at]);

  const [selectedDate, setSelectedDate] = useState<ISODate>(today);
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);

  const selectedMonthKey = selectedDate.slice(0, 7);

  const { data: visits, error, loading, reload } = useApi(() => api.visits.list(selectedMonthKey), [selectedMonthKey], {
    pollMs: 15000,
    revalidateOnFocus: true,
  });

  if (loading && !visits) return <ScreenLoading />;
  if (error || !visits) return <ScreenError onRetry={reload} />;

  const todayCount = visits.filter((v) => v.date === today).length;
  const dayVisits = visits.filter((v) => v.date === selectedDate);
  const activeVisit: CalendarVisit | null =
    dayVisits.find((v) => v.id === selectedVisitId) ?? dayVisits[0] ?? null;

  const subtitle =
    todayCount > 0
      ? `${formatHeaderDate(at)} · ${todayCount} ${plural(todayCount, "wizyta", "wizyty", "wizyt")} dziś`
      : `${formatHeaderDate(at)} · brak wizyt na dziś`;

  return (
    <main
      style={{
        height: "100%",
        minHeight: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "32px 40px",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
      }}
    >
      <header style={{ display: "flex", flexDirection: "column", gap: "4px", flex: "none" }}>
        <h1 className="display" style={{ margin: 0 }}>
          Strona główna
        </h1>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          {subtitle}
        </p>
      </header>

      <div className="t-home-layout">
        <DayScheduleCard
          today={today}
          nowInstant={at}
          selectedDate={selectedDate}
          onSelectDate={(date) => {
            setSelectedDate(date);
            setSelectedVisitId(null);
          }}
          dayVisits={dayVisits}
          activeVisitId={activeVisit?.id ?? null}
          onSelectVisit={(visit) => setSelectedVisitId(visit.id)}
        />

        {activeVisit ? (
          <PatientWeekSummary key={activeVisit.id} visit={activeVisit} />
        ) : (
          <section
            className="t-card"
            aria-label="Brak wizyt"
            style={{
              width: "100%",
              minWidth: 0,
              minHeight: "420px",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: "10px",
              padding: "24px",
              boxSizing: "border-box",
            }}
          >
            <span className="th-widget-icon">
              <Icon name="event_busy" size={20} />
            </span>
            <h2 className="title-sm" style={{ margin: 0 }}>
              Brak zaplanowanych wizyt
            </h2>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)", maxWidth: "360px" }}>
              {selectedDate === today
                ? "W dniu dzisiejszym nie ma żadnych wizyt. Użyj strzałek przy dacie, aby sprawdzić inne dni."
                : "W wybranym dniu nie ma zaplanowanych wizyt. Przełącz dzień strzałkami lub wróć do dzisiejszego dnia."}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
