import type { ReactNode } from "react";
import { ConfigScreen } from "@/features/config/ConfigScreen";

export default function ConfigLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ConfigScreen />
      {children}
    </>
  );
}
