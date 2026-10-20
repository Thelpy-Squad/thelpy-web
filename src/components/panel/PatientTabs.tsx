"use client";

import Link from "next/link";
import { Icon } from "@/components/ds/Icon";
import { usePatient } from "@/lib/patient/PatientProvider";

export type PatientTab = "config" | "homework" | "session";

/** nav.t-tabs: Konfiguracja / Zadania domowe / Widok sesji. */
export function PatientTabs({ active }: { active: PatientTab }) {
  const { patient } = usePatient();
  const base = `/patients/${patient.patient.id}`;
  const tabs: { id: PatientTab; icon: string; label: string; href: string }[] = [
    { id: "config", icon: "tune", label: "Konfiguracja", href: `${base}/config` },
    { id: "homework", icon: "task_alt", label: "Zadania domowe", href: `${base}/homework` },
    { id: "session", icon: patient.sessionUnlocked ? "insights" : "lock", label: "Widok sesji", href: `${base}/session` },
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
