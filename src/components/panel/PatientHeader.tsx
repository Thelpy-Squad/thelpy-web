"use client";

import type { ReactNode } from "react";
import { usePatient } from "@/lib/patient/PatientProvider";
import { Crumb } from "./Crumb";
import { PatientTabs, type PatientTab } from "./PatientTabs";

/** Crumb + alias h1 + subtitle (+ right slot) + tabs. Used by T04–T07. */
export function PatientHeader({ subtitle, right, tab }: { subtitle: string; right?: ReactNode; tab: PatientTab }) {
  const { patient } = usePatient();
  return (
    <header style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Crumb />
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <h1 className="display" style={{ margin: 0 }}>
            {patient.patient.alias}
          </h1>
          <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {subtitle}
          </p>
        </div>
        {right}
      </div>
      <PatientTabs active={tab} />
    </header>
  );
}
