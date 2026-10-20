"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { ConfigForm } from "./ConfigForm";

/** T04 Konfiguracja pacjenta. The T07 end-therapy dialog is open on the config/end segment. */
export function ConfigScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const segment = useSelectedLayoutSegment();
  const config = useApi(() => api.config.get(id), [id]);
  const upcoming = useApi(() => api.sessions.upcoming(id, 3), [id]);

  if (config.error || upcoming.error) {
    return (
      <ScreenError
        onRetry={() => {
          config.reload();
          upcoming.reload();
        }}
      />
    );
  }
  if (!config.data || !upcoming.data) return <ScreenLoading />;

  return (
    <ConfigForm
      key={config.data.updatedAt}
      config={config.data}
      sessions={upcoming.data}
      dialogOpen={segment === "end"}
    />
  );
}
