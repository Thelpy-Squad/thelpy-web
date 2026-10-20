"use client";

import { Button, Icon } from "@/components/ds";
import type { ScheduleRule, Session } from "@/lib/api/types";
import { formatScheduleTag, toSessionRows } from "@/lib/format";

export interface SessionCalendarCardProps {
  schedule: ScheduleRule;
  sessions: Session[];
}

/** "Kalendarz sesji" card (T04 b). "Zmień termin" stays visible but has no target yet (Q3). */
export function SessionCalendarCard({ schedule, sessions }: SessionCalendarCardProps) {
  const rows = toSessionRows(sessions);
  return (
    <section
      className="t-card"
      aria-labelledby="h-cal"
      style={{ display: "flex", flexDirection: "column", gap: "12px" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <h2 id="h-cal" className="title" style={{ margin: 0 }}>
          Kalendarz sesji
        </h2>
        <span className="caption t-tag">{formatScheduleTag(schedule)}</span>
      </div>
      <div>
        {rows.map((r) => (
          <div className="t-row" key={r.id}>
            <Icon name={r.icon} size={20} />
            {r.caption ? (
              <div style={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
                <span className="body">{r.title}</span>
                <span className="caption" style={{ color: "var(--text-secondary)" }}>
                  {r.caption}
                </span>
              </div>
            ) : (
              <span className="body" style={{ flexGrow: 1 }}>
                {r.title}
              </span>
            )}
            <Button variant="text" size="small">
              Zmień termin
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
