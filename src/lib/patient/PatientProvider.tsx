"use client";

import { useParams, useRouter, useSelectedLayoutSegment } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ScreenError, ScreenLoading } from "@/components/panel/ScreenState";
import { api } from "../api";
import type { PatientConfig, PatientSummary } from "../api/types";
import { useApi } from "../hooks/useApi";

export interface PatientContextValue {
  patient: PatientSummary;
  config: PatientConfig | null;
  reload: () => void;
  reloadConfig: () => Promise<void>;
  setConfig: (config: PatientConfig) => void;
}

const PatientContext = createContext<PatientContextValue | null>(null);

/** Where the current segment must go for this patient, or null when it may render. */
function redirectFor(
  id: string,
  segment: string | null,
  p: PatientSummary | null,
  config: PatientConfig | null,
): string | null {
  if (!p) return "/patients";
  const status = p.patient.status;
  if (segment === "connection") return status === "pending" ? null : status === "ended" ? "/patients" : `/patients/${id}/config`;
  if (status === "pending") return `/patients/${id}/connection`;
  if (status === "ended") return "/patients";
  // Route Guard: blokada wyłączonych zakładek
  if (config && config.widgets) {
    if (segment === "homework" && !config.widgets.homework) return `/patients/${id}/config`;
    if (segment === "notes" && !config.widgets.notes) return `/patients/${id}/config`;
    if (segment === "stress-moments" && !config.widgets.stress) return `/patients/${id}/config`;
  }
  return null;
}

/** Loads the patient of the [patientId] route and enforces status-based redirects. */
export function PatientProvider({ children }: { children: ReactNode }) {
  const { patientId } = useParams<{ patientId: string }>();
  const segment = useSelectedLayoutSegment();
  const router = useRouter();
  const { data, error, loading, reload } = useApi(() => api.patients.get(patientId), [patientId]);
  const {
    data: apiConfig,
    error: configError,
    reload: reloadConfigApi,
  } = useApi(() => api.config.get(patientId), [patientId]);

  const [savedConfig, setSavedConfig] = useState<PatientConfig | null>(null);

  const config = (savedConfig && savedConfig.patientId === patientId ? savedConfig : undefined) ?? apiConfig ?? null;

  const reloadConfig = useCallback(async () => {
    setSavedConfig(null);
    reloadConfigApi();
  }, [reloadConfigApi]);

  const target = data === undefined || config === null ? null : redirectFor(patientId, segment, data, config);

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  const reloadAll = useCallback(() => {
    reload();
    void reloadConfig();
  }, [reload, reloadConfig]);

  const value = useMemo(
    () => (data ? { patient: data, config, reload: reloadAll, reloadConfig, setConfig: setSavedConfig } : null),
    [data, config, reloadAll, reloadConfig],
  );

  if ((error && !data) || (configError && !config)) return <ScreenError onRetry={reloadAll} />;
  if ((loading && data === undefined) || (data && config === null) || target || !value) return <ScreenLoading />;
  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>;
}

/** The patient of the current /patients/[patientId]/… route. */
export function usePatient(): PatientContextValue {
  const v = useContext(PatientContext);
  if (!v) throw new Error("usePatient must be used under /patients/[patientId]");
  return v;
}
