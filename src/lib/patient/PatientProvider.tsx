"use client";

import { useParams, useRouter, useSelectedLayoutSegment } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ScreenError, ScreenLoading } from "@/components/panel/ScreenState";
import { api } from "../api";
import { ApiError } from "../api/errors";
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

const SEGMENT_WIDGET_MAP: Record<string, keyof PatientConfig["widgets"]> = {
  homework: "homework",
  notes: "notes",
  "stress-moments": "stress",
  mood: "mood",
};
export function redirectFor(
    id: string,
    segment: string | null,
    p: PatientSummary | null,
    config: PatientConfig | null,
): string | null {
  if (!p || p.patient.status === "ended") return "/patients";
  const { status } = p.patient;
  const configUrl = `/patients/${id}/config`;

  if (status === "pending") {
    return segment === "connection" ? null : `/patients/${id}/connection`;
  }

  if (segment === "connection") return configUrl;

  if (segment && config?.widgets) {
    const widgetKey = SEGMENT_WIDGET_MAP[segment];
    if (widgetKey && !config.widgets[widgetKey]) {
      return configUrl;
    }
  }
  return null;
}

/** Loads the patient of the [patientId] route and enforces status-based redirects. */
export function PatientProvider({ children }: { children: ReactNode }) {
  const { patientId } = useParams<{ patientId: string }>();
  const segment = useSelectedLayoutSegment();
  const router = useRouter();
  const { data, error, loading, reload } = useApi(() => api.patients.get(patientId), [patientId], {
    pollMs: 10000,
    revalidateOnFocus: true,
  });
  const {
    data: apiConfig,
    error: configError,
    reload: reloadConfigApi,
  } = useApi(() => api.config.get(patientId), [patientId], { revalidateOnFocus: true });

  const [savedConfig, setSavedConfig] = useState<PatientConfig | null>(null);

  const config = (savedConfig && savedConfig.patientId === patientId ? savedConfig : undefined) ?? apiConfig ?? null;

  const reloadConfig = useCallback(async () => {
    setSavedConfig(null);
    reloadConfigApi();
  }, [reloadConfigApi]);

  const isNotFound =
    (configError instanceof ApiError && configError.code === "not_found") ||
    (error instanceof ApiError && error.code === "not_found");

  const target = isNotFound
    ? "/patients"
    : data === undefined || config === null
      ? null
      : redirectFor(patientId, segment, data, config);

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

  if (target) return <ScreenLoading />;
  if ((error && !data) || (configError && !config)) return <ScreenError onRetry={reloadAll} />;
  if ((loading && data === undefined) || (data && config === null) || !value) return <ScreenLoading />;
  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>;
}

/** The patient of the current /patients/[patientId]/… route. */
export function usePatient(): PatientContextValue {
  const v = useContext(PatientContext);
  if (!v) throw new Error("usePatient must be used under /patients/[patientId]");
  return v;
}
