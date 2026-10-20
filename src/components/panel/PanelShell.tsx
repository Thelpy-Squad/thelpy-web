"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { WebSidebar, type NavItem } from "@/components/ds/WebSidebar";
import { useSession } from "@/lib/auth/AuthProvider";

const NAV_ITEMS: NavItem[] = [
  { id: "patients", label: "Pacjenci", icon: "group", href: "/patients" },
  { id: "tasks", label: "Zadania domowe", icon: "checklist" },
  { id: "settings", label: "Ustawienia", icon: "settings" },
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
        minHeight: "100vh",
        boxSizing: "border-box",
        display: "flex",
        flexWrap: "wrap",
        background: "var(--background)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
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
      {children}
    </div>
  );
}
