import type { Metadata } from "next";
import { LoginScreen } from "@/features/login/LoginScreen";

export const metadata: Metadata = { title: "Logowanie" };

export default function Page() {
  return <LoginScreen />;
}
