"use client";

import type { ReactNode } from "react";
import { SnackbarProvider } from "@/components/panel/SnackbarProvider";
import { AuthProvider } from "@/lib/auth/AuthProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <SnackbarProvider>{children}</SnackbarProvider>
    </AuthProvider>
  );
}
