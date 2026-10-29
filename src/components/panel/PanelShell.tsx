"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { WebSidebar, type NavItem } from "@/components/ds/WebSidebar";
import { useSession } from "@/lib/auth/AuthProvider";

const NAV_ITEMS: NavItem[] = [
  { id: "patients", label: "Pacjenci", icon: "group", href: "/patients" },
  { id: "settings", label: "Ustawienia", icon: "settings" },
    { id: "account", label: "Konto", icon: "account_circle" }
];

/** App frame for every logged-in page: sidebar (248px) + the screen's own <main>. */
export function PanelShell({ children }: { children: ReactNode }) {
  const { therapist, logout } = useSession();
  const router = useRouter();
  return (
    <div
      id="panel-app"
      style={{
        width: "100%",
        height: "100vh",
        boxSizing: "border-box",
        display: "flex",
        background: "var(--background)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
        overflow: "hidden"
      }}
    >
      <div style={{ flex: "0 0 248px", display: "flex" }}>
        <WebSidebar
          items={NAV_ITEMS}
          active="patients"
          therapist={therapist?.name}
          center={therapist?.center}
          onLogout={async () => {
            await logout();
            router.replace("/login");
          }}
        />
      </div>
      <div style={{ flex: 1, overflow: "auto", minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}
