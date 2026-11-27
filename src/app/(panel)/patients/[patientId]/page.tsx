import type { Metadata } from "next";
import { PatientOverviewScreen } from "@/features/patients/PatientOverviewScreen";

export const metadata: Metadata = { title: "Profil pacjenta" };

export default function Page() {
  return <PatientOverviewScreen />;
}
