"use client";

import { Icon } from "@/components/ds";
import type { SharedMoment, SharedNote } from "@/lib/api/types";
import { formatMomentLabel, formatSharedAt } from "@/lib/format";

function MomentRow({ moment }: { moment: SharedMoment }) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "8px",
        alignItems: "center",
        padding: "12px 16px",
        borderRadius: "12px",
        background: "var(--surface-muted)",
      }}
    >
      <span
        aria-hidden="true"
        style={{ width: "12px", height: "12px", borderRadius: "50%", background: "var(--tension-high)" }}
      />
      <span className="label">{formatMomentLabel(moment)}</span>
      {moment.emotions.map((emotion) => (
        <span
          key={emotion}
          className="caption"
          style={{ padding: "2px 10px", borderRadius: "9999px", background: "var(--surface)" }}
        >
          {emotion}
        </span>
      ))}
      {moment.takenToSession ? (
        <span className="caption" style={{ color: "var(--text-secondary)" }}>
          · zabrane na sesję
        </span>
      ) : null}
    </div>
  );
}

/** The notes the patient shares live during the session (T06-notes). */
export function SharedNoteCard({ note }: { note: SharedNote }) {
  const last = note.sections.length - 1;
  return (
    <section
      className="t-card"
      aria-labelledby="h-notes"
      style={{
        flexBasis: "520px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        boxShadow: "inset 0 0 0 2px var(--primary-container)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px 16px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <h2
          id="h-notes"
          className="title-sm"
          style={{ margin: 0, display: "inline-flex", gap: "8px", alignItems: "center" }}
        >
          <Icon name="edit_note" size={20} />
          Notes udostępniony przez pacjentkę
        </h2>
        <span
          className="caption"
          style={{ display: "inline-flex", gap: "4px", alignItems: "center", color: "var(--text-secondary)" }}
        >
          <Icon name="visibility" size={16} />
          {formatSharedAt(note)}
        </span>
      </div>
      {note.sections.map((section, i) => (
        <div
          key={i}
          style={
            i === last
              ? { display: "flex", flexDirection: "column", gap: "8px" }
              : {
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  paddingBottom: "12px",
                  borderBottom: "1px solid var(--outline)",
                }
          }
        >
          <p className="label" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {section.title}
          </p>
          <p className="body" style={{ margin: 0 }}>
            {section.body}
          </p>
          {section.moment ? <MomentRow moment={section.moment} /> : null}
        </div>
      ))}
    </section>
  );
}
