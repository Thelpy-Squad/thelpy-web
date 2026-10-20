import type { Metadata } from "next";
import { ConnectionScreen } from "@/features/connection/ConnectionScreen";

export const metadata: Metadata = { title: "Kod połączenia" };

export default function Page() {
  return <ConnectionScreen />;
}
