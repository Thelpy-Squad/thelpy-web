"use client";

import { ScreenError, ScreenLoading } from "@/components/panel";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";
import { LockedView } from "./LockedView";
import { UnlockedView } from "./UnlockedView";

export function SessionScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const { data: view, error, loading, reload } = useApi(() => api.sessions.getView(id), [id], {
    pollMs: 30000,
    revalidateOnFocus: true,
  });

  if (loading && !view) return <ScreenLoading />;
  if (error || !view) return <ScreenError onRetry={reload} />;

  if (view.state === "locked") return <LockedView next={view.nextSession} />;
  return <UnlockedView view={view} />;
}
