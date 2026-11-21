"use client";

import { useEffect, useMemo, useRef } from "react";
import { Button } from "@/components/ds";
import { Icon } from "@/components/ds";
import { Pill } from "@/components/panel";
import type { CalendarVisit, ISODate } from "@/lib/api/types";
import { WEEKDAY_NOMINATIVE, capitalize, dayMonth, plural, wdIndex } from "@/lib/format/polish";
import { addDays, localTime } from "@/lib/time";
import { formatTime, toMinutes } from "@/lib/timeOfDay";

const HOUR_HEIGHT = 64;
const TOTAL_HEIGHT = 24 * HOUR_HEIGHT;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

interface PositionedVisit {
  visit: CalendarVisit;
  top: number;
  height: number;
  lane: number;
  laneCount: number;
}

function layoutDayVisits(visits: CalendarVisit[]): PositionedVisit[] {
  const sorted = [...visits].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  const placed: { visit: CalendarVisit; start: number; end: number; lane: number; group: number }[] = [];
  const laneEnds: number[] = [];
  let group = 0;
  let groupMaxEnd = -1;

  for (const visit of sorted) {
    const start = toMinutes(visit.startTime);
    const end = Math.max(start + 25, toMinutes(visit.endTime));
    if (start >= groupMaxEnd) {
      group += 1;
      laneEnds.length = 0;
    }
    let lane = laneEnds.findIndex((le) => le <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    groupMaxEnd = Math.max(groupMaxEnd, end);
    placed.push({ visit, start, end, lane, group });
  }

  const groupCounts = new Map<number, number>();
  for (const item of placed) {
    groupCounts.set(item.group, Math.max(groupCounts.get(item.group) ?? 1, item.lane + 1));
  }

  return placed.map((item) => {
    const durationMin = Math.max(25, toMinutes(item.visit.endTime) - toMinutes(item.visit.startTime));
    return {
      visit: item.visit,
      top: (item.start / 60) * HOUR_HEIGHT,
      height: Math.max(32, (durationMin / 60) * HOUR_HEIGHT - 2),
      lane: item.lane,
      laneCount: groupCounts.get(item.group) ?? 1,
    };
  });
}

export interface DayScheduleCardProps {
  today: ISODate;
  nowInstant: Date;
  selectedDate: ISODate;
  onSelectDate: (date: ISODate) => void;
  dayVisits: CalendarVisit[];
  activeVisitId: string | null;
  onSelectVisit: (visit: CalendarVisit) => void;
}

export function DayScheduleCard({
  today,
  nowInstant,
  selectedDate,
  onSelectDate,
  dayVisits,
  activeVisitId,
  onSelectVisit,
}: DayScheduleCardProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isTodaySelected = selectedDate === today;

  const positioned = useMemo(() => layoutDayVisits(dayVisits), [dayVisits]);

  const currentTimeMinutes = useMemo(() => {
    const [h, m] = localTime(nowInstant).split(":").map(Number);
    return h * 60 + m;
  }, [nowInstant]);

  const earliestHour = useMemo(() => {
    if (dayVisits.length === 0) return 8;
    const minMin = Math.min(...dayVisits.map((v) => toMinutes(v.startTime)));
    return Math.floor(minMin / 60);
  }, [dayVisits]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const targetHour = isTodaySelected && dayVisits.length === 0 ? Math.floor(currentTimeMinutes / 60) : earliestHour;
    el.scrollTop = Math.max(0, (targetHour - 1) * HOUR_HEIGHT);
  }, [selectedDate, earliestHour, isTodaySelected, dayVisits.length, currentTimeMinutes]);

  const dayTitle = `${capitalize(WEEKDAY_NOMINATIVE[wdIndex(selectedDate)])}, ${dayMonth(selectedDate)}`;

  return (
    <section
      className="t-card"
      aria-label="Harmonogram dnia"
      style={{
        width: "100%",
        minWidth: 0,
        minHeight: "420px",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        padding: "20px",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", minWidth: 0 }}>
          <button
            type="button"
            className="t-action-icon"
            style={{ width: "32px", height: "32px", flex: "none" }}
            aria-label="Poprzedni dzień"
            title="Poprzedni dzień"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
          >
            <Icon name="chevron_left" size={20} />
          </button>
          <h2
            className="title-sm"
            style={{
              flex: 1,
              minWidth: 0,
              margin: 0,
              textAlign: "center",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {dayTitle}
          </h2>
          <button
            type="button"
            className="t-action-icon"
            style={{ width: "32px", height: "32px", flex: "none" }}
            aria-label="Następny dzień"
            title="Następny dzień"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
          >
            <Icon name="chevron_right" size={20} />
          </button>
          <div style={{ flex: "none" }}>
            <Button
              variant="tonal"
              size="small"
              disabled={isTodaySelected}
              onClick={() => onSelectDate(today)}
            >
              Dziś
            </Button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <Pill tone={dayVisits.length > 0 ? "primary" : "muted"} icon="event" padding="4px 12px">
            {dayVisits.length} {plural(dayVisits.length, "wizyta", "wizyty", "wizyt")}
          </Pill>
          {isTodaySelected ? (
            <span className="caption" style={{ color: "var(--primary)", fontWeight: 600 }}>
              Dzisiaj
            </span>
          ) : null}
        </div>
      </div>

      <div ref={scrollRef} className="t-day-timeline-scroll" aria-label="Podziałka godzinowa">
        <div className="t-day-timeline-canvas" style={{ height: `${TOTAL_HEIGHT}px` }}>
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="t-day-hour-row"
              style={{ top: `${hour * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
            >
              <span className="caption t-day-hour-label">{`${String(hour).padStart(2, "0")}:00`}</span>
              <div className="t-day-hour-line" />
            </div>
          ))}

          {isTodaySelected ? (
            <div
              className="t-day-now-line"
              style={{ top: `${(currentTimeMinutes / 60) * HOUR_HEIGHT}px` }}
              aria-hidden="true"
            />
          ) : null}

          <div className="t-day-events-layer">
            {positioned.map(({ visit, top, height, lane, laneCount }) => {
              const isSelected = visit.id === activeVisitId;
              const widthPct = 100 / laneCount;
              const leftPct = lane * widthPct;
              const showMeta = height >= 50;

              return (
                <button
                  key={visit.id}
                  type="button"
                  className="t-day-visit"
                  aria-pressed={isSelected}
                  onClick={() => onSelectVisit(visit)}
                  style={{
                    top: `${top + 1}px`,
                    height: `${height}px`,
                    left: `calc(${leftPct}% + 2px)`,
                    width: `calc(${widthPct}% - 4px)`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      width: "100%",
                      minWidth: 0,
                    }}
                  >
                    <span className="body-sm" style={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {visit.patientAlias}
                    </span>
                    <span
                      className="caption"
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        color: isSelected ? "var(--on-primary-container)" : "var(--primary)",
                        flex: "none",
                      }}
                    >
                      {formatTime(visit.startTime)}–{formatTime(visit.endTime)}
                    </span>
                  </div>
                  {showMeta ? (
                    <span
                      className="caption"
                      style={{
                        color: isSelected ? "var(--on-primary-container)" : "var(--text-secondary)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {visit.seriesId ? "Wizyta cykliczna" : "Wizyta pojedyncza"}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
