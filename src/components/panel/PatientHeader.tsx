"use client";

import type { ReactNode } from "react";
import { formatPatientSubtitle } from "@/lib/format";
import { usePatient } from "@/lib/patient/PatientProvider";
import { Crumb } from "./Crumb";
export type PatientTab = "config" | "homework" | "notes" | "stress-moments" | "session" | "mood";

export interface PatientHeaderProps {
  subtitle?: string;
  right?: ReactNode;
  tab?: PatientTab;
  crumbHref?: string;
  crumbLabel?: string;
}

/** Crumb + alias h1 + subtitle (+ right slot). Used by patient screens. */
export function PatientHeader({
  subtitle,
  right,
  tab = "config",
  crumbHref,
  crumbLabel,
}: PatientHeaderProps) {
  const { patient } = usePatient();
  const text = subtitle ?? formatPatientSubtitle(patient.patient);
  const id = patient.patient.id;

  const isConfig = tab === "config";
  const href = crumbHref ?? (isConfig ? "/patients" : `/patients/${id}/config`);
  const label = crumbLabel ?? (isConfig ? "Pacjenci" : "Konfiguracja");

  return (
    <header style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Crumb href={href} label={label} />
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
            {text}
          </p>
        </div>
        {right}
      </div>
    </header>
  );
}
