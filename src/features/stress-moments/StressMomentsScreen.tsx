"use client";

import { Icon } from "@/components/ds";
import { PatientHeader } from "@/components/panel";

export function StressMomentsScreen() {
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
      <PatientHeader tab="stress-moments" />

      <section
        className="t-card"
        aria-label="Brak dostępnych ustawień"
        style={{
          width: "100%",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: "10px",
          padding: "32px 24px",
          boxSizing: "border-box",
        }}
      >
        <span className="th-widget-icon">
          <Icon name="tune" size={20} />
        </span>
        <h2 className="title-sm" style={{ margin: 0 }}>
          Brak dostępnych ustawień
        </h2>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)", maxWidth: "420px" }}>
          Narzędzie „Momenty stresu” nie posiada obecnie dodatkowych ustawień do skonfigurowania.
        </p>
      </section>
    </main>
  );
}
