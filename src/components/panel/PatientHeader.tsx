"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ds";
import { formatPatientSubtitle } from "@/lib/format";
import { usePatient } from "@/lib/patient/PatientProvider";
import { Crumb } from "./Crumb";

export type PatientTab = "overview" | "config" | "connect" | "homework" | "notes" | "stress-moments" | "session" | "mood";

export interface PatientHeaderProps {
  subtitle?: string;
  right?: ReactNode;
  tab?: PatientTab;
  crumbHref?: string;
  crumbLabel?: string;
}

const TOOL_TABS: readonly PatientTab[] = ["config", "homework", "notes", "stress-moments", "mood"];

/** Crumb + alias h1 + subtitle (+ right slot) + horizontal profile tabs. */
export function PatientHeader({
  subtitle,
  right,
  tab = "overview",
  crumbHref,
  crumbLabel,
}: PatientHeaderProps) {
  const { patient } = usePatient();
  const text = subtitle ?? formatPatientSubtitle(patient.patient);
  const id = patient.patient.id;

  const isTopLevel = tab === "overview" || tab === "config" || tab === "connect";
  const href = crumbHref ?? (isTopLevel ? "/patients" : tab === "session" ? `/patients/${id}` : `/patients/${id}/config`);
  const label = crumbLabel ?? (isTopLevel ? "Pacjenci" : tab === "session" ? "Podsumowanie" : "Opcje");

  const tabs = [
    {
      id: "overview",
      label: "Podsumowanie",
      icon: "insights",
      href: `/patients/${id}`,
      active: tab === "overview",
    },
    {
      id: "config",
      label: "Opcje",
      icon: "tune",
      href: `/patients/${id}/config`,
      active: TOOL_TABS.includes(tab),
    },
    {
      id: "connect",
      label: "Połącz",
      icon: "qr_code_2",
      href: `/patients/${id}/connect`,
      active: tab === "connect",
    },
  ];

  return (
    <header style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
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
      </div>

      {patient.patient.status !== "pending" ? (
        <nav className="t-tabs" aria-label="Nawigacja profilu pacjenta">
          {tabs.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="t-tab"
              aria-current={item.active ? "page" : undefined}
            >
              <Icon name={item.icon} size={18} fill={item.active} />
              <span className="label">{item.label}</span>
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
