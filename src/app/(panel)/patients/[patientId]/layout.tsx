"use client";

import type { ReactNode } from "react";
import { PatientProvider } from "@/lib/patient/PatientProvider";

/** Loads the patient and redirects by status (pending -> connection, ended/unknown -> list). */
export default function PatientLayout({ children }: { children: ReactNode }) {
  return <PatientProvider>{children}</PatientProvider>;
}
