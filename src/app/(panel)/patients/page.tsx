import type { Metadata } from "next";
import { PatientsScreen } from "@/features/patients/PatientsScreen";

export const metadata: Metadata = { title: "Pacjenci" };

export default function Page() {
  return <PatientsScreen />;
}
