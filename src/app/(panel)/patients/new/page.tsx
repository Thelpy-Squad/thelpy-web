import type { Metadata } from "next";
import { NewPatientScreen } from "@/features/connection/NewPatientScreen";

export const metadata: Metadata = { title: "Nowy pacjent" };

export default function Page() {
  return <NewPatientScreen />;
}
