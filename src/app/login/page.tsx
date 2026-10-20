import type { Metadata } from "next";
import { LoginScreen } from "@/features/login/LoginScreen";

export const metadata: Metadata = { title: "Logowanie" };

// PLACEHOLDER (foundation). Package H1 replaces this whole file.
export default function Page() {
  return <LoginScreen />;
}
