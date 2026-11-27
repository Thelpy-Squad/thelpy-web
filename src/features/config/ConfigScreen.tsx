"use client";

import { ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { ConfigForm } from "./ConfigForm";

/** T04 Konfiguracja pacjenta. */
export function ConfigScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const config = useApi(() => api.config.get(id), [id]);

  if (config.error) {
    return <ScreenError onRetry={config.reload} />;
  }
  if (!config.data) return <ScreenLoading />;

  return (
    <ConfigForm
      key={config.data.updatedAt}
      config={config.data}
      onReload={config.reload}
    />
  );
}
