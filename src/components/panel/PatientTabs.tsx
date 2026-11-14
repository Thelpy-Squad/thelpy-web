"use client";

import Link from "next/link";
import { Icon } from "@/components/ds/Icon";
import { usePatient } from "@/lib/patient/PatientProvider";

export type PatientTab = "config" | "homework" | "notes" | "stress-moments" | "session" | "mood";

/** nav.t-tabs: Konfiguracja. */
export function PatientTabs({ active }: { active: PatientTab }) {
  const { patient } = usePatient();
  const base = `/patients/${patient.patient.id}`;
  const tabs = [
    { id: "config" as const, icon: "tune", label: "Konfiguracja", href: `${base}/config`, visible: true },
  ];

  return (
    <nav className="t-tabs" aria-label="Sekcje pacjenta">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          className="t-tab label"
          aria-current={t.id === active ? "page" : undefined}
        >
          <Icon name={t.icon} size={20} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
