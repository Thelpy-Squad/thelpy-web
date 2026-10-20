"use client";

import { Icon } from "@/components/ds";
import { PatientHeader, Pill, SessionLockedArt } from "@/components/panel";
import { now } from "@/lib/clock";
import { formatLockedSubtitle, formatPreviewCaption, formatUnlockHeadline, formatUnlockPill } from "@/lib/format";
import type { Session } from "@/lib/api/types";

const GHOST_CARDS: { bars: { width: string; height?: string; radius?: string }[] }[] = [
  {
    bars: [{ width: "40%" }, { width: "24%", height: "28px", radius: "8px" }, { width: "70%" }],
  },
  {
    bars: [{ width: "50%" }, { width: "30%", height: "28px", radius: "8px" }, { width: "60%" }],
  },
  {
    bars: [{ width: "36%" }, { width: "28%", height: "28px", radius: "8px" }, { width: "64%" }],
  },
];

const BAR_HEIGHTS = ["20%", "55%", "35%", "20%", "40%", "20%", "30%"];

export function LockedView({ next }: { next: Session | null }) {
  const today = now();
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
      <PatientHeader subtitle={formatLockedSubtitle(today, next)} tab="session" />

      <section
        aria-labelledby={next ? "h-lock" : undefined}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "40px",
          alignItems: "center",
          padding: "40px",
          borderRadius: "24px",
          background: "var(--surface)",
          boxShadow: "inset 0 0 0 1px var(--outline)",
        }}
      >
        <SessionLockedArt />
        <div style={{ flex: "1 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: "12px" }}>
          {next ? (
            <Pill tone="primary" icon="schedule" style={{ alignSelf: "flex-start" }}>
              {formatUnlockPill(next, today)}
            </Pill>
          ) : null}
          {next ? (
            <h2 id="h-lock" className="headline" style={{ margin: 0 }}>
              {formatUnlockHeadline(next)}
            </h2>
          ) : null}
          <p className="body" style={{ margin: 0, color: "var(--text-secondary)", maxWidth: "560px" }}>
            Tak umawiacie się z pacjentką na początku terapii: dane z aplikacji widzisz tylko w dniu spotkania, żeby
            czas między sesjami należał do niej. Do tego czasu panel nie pobiera żadnych liczb.
          </p>
          <ul className="t-list" style={{ paddingTop: "8px" }}>
            <li>
              <span className="ic">
                <Icon name="bolt" size={20} />
              </span>
              <span className="body-sm">
                <b className="label">Momenty stresu</b> – ile ich było i o jakiej porze dnia. Bez treści i bez danych z
                czujników.
              </span>
            </li>
            <li>
              <span className="ic">
                <Icon name="task_alt" size={20} />
              </span>
              <span className="body-sm">
                <b className="label">Zadania domowe</b> – które zostały wykonane w tym tygodniu.
              </span>
            </li>
            <li>
              <span className="ic">
                <Icon name="edit_note" size={20} />
              </span>
              <span className="body-sm">
                <b className="label">Notes</b> – tylko te sekcje, które pacjentka sama pokaże na sesji.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {next ? (
        <section aria-label="Podgląd układu bez danych" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <p className="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {formatPreviewCaption(next)}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }} aria-hidden="true">
            {GHOST_CARDS.map((card, i) => (
              <div key={i} className="t-ghost" style={{ flex: "1 1 220px" }}>
                {card.bars.map((bar, j) => (
                  <div
                    key={j}
                    className="t-bar"
                    style={{
                      width: bar.width,
                      ...(bar.height ? { height: bar.height } : {}),
                      ...(bar.radius ? { borderRadius: bar.radius } : {}),
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }} aria-hidden="true">
            <div
              className="t-ghost"
              style={{
                flex: "1 1 380px",
                height: "200px",
                justifyContent: "flex-end",
                flexDirection: "row",
                alignItems: "flex-end",
                gap: "18px",
              }}
            >
              {BAR_HEIGHTS.map((h, i) => (
                <div key={i} className="t-bar" style={{ flex: 1, height: h, borderRadius: "8px" }} />
              ))}
            </div>
            <div
              className="t-ghost"
              style={{
                flex: "1 1 380px",
                height: "200px",
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                gap: "8px",
              }}
            >
              {Array.from({ length: 28 }, (_, i) => (
                <div key={i} className="t-bar" style={{ height: "auto", borderRadius: "6px" }} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
