"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { PanelShell } from "@/components/panel/PanelShell";
import { useSession } from "@/lib/auth/AuthProvider";

/** Client auth guard (covers stale cookies) + the sidebar shell. */
export default function PanelLayout({ children }: { children: ReactNode }) {
  const { status, loggedOut } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status !== "anonymous") return;
    if (loggedOut) router.replace("/login");
    else router.replace("/login?next=" + encodeURIComponent(window.location.pathname + window.location.search));
  }, [status, loggedOut, router]);

  if (status !== "authenticated") return null;
  return <PanelShell>{children}</PanelShell>;
}
