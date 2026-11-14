import type { Metadata } from "next";
import { MoodScreen } from "@/features/mood";

export const metadata: Metadata = { title: "Samopoczucie" };

export default function Page() {
  return <MoodScreen />;
}
