import type { Metadata } from "next";
import { PatientConnectScreen } from "@/features/connection/PatientConnectScreen";

export const metadata: Metadata = { title: "Połącz" };

export default function Page() {
  return <PatientConnectScreen />;
}
