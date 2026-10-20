"use client";

import { useParams, useRouter, useSelectedLayoutSegment } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { ScreenError, ScreenLoading } from "@/components/panel/ScreenState";
import { api } from "../api";
import type { PatientSummary } from "../api/types";
import { useApi } from "../hooks/useApi";

export interface PatientContextValue {
  patient: PatientSummary;
  reload: () => void;
}

const PatientContext = createContext<PatientContextValue | null>(null);

/** Where the current segment must go for this patient, or null when it may render. */
function redirectFor(id: string, segment: string | null, p: PatientSummary | null): string | null {
  if (!p) return "/patients";
  const status = p.patient.status;
  if (segment === "connection") return status === "pending" ? null : status === "ended" ? "/patients" : `/patients/${id}/config`;
  if (status === "pending") return `/patients/${id}/connection`;
  if (status === "ended") return "/patients";
  return null;
}

/** Loads the patient of the [patientId] route and enforces status-based redirects. */
export function PatientProvider({ children }: { children: ReactNode }) {
  const { patientId } = useParams<{ patientId: string }>();
  const segment = useSelectedLayoutSegment();
  const router = useRouter();
  const { data, error, loading, reload } = useApi(() => api.patients.get(patientId), [patientId]);

  const target = data === undefined ? null : redirectFor(patientId, segment, data);

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  const value = useMemo(() => (data ? { patient: data, reload } : null), [data, reload]);

  if (error && !data) return <ScreenError onRetry={reload} />;
  if ((loading && data === undefined) || target || !value) return <ScreenLoading />;
  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>;
}

/** The patient of the current /patients/[patientId]/… route. */
export function usePatient(): PatientContextValue {
  const v = useContext(PatientContext);
  if (!v) throw new Error("usePatient must be used under /patients/[patientId]");
  return v;
}
