import type { Metadata } from "next";
import { HomeScreen } from "@/features/home/HomeScreen";

export const metadata: Metadata = { title: "Strona główna" };

export default function Page() {
  return <HomeScreen />;
}
