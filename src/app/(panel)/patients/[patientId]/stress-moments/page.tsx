import type { Metadata } from "next";
import { StressMomentsScreen } from "@/features/stress-moments/StressMomentsScreen";

export const metadata: Metadata = { title: "Momenty stresowe" };

export default function Page() {
  return <StressMomentsScreen />;
}
