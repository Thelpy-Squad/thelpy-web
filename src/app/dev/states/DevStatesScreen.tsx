"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ds/Button";
import {
  describeClock,
  listPendingPatients,
  loadEmpty,
  resetToDefault,
  simulatePairing,
} from "@/lib/api/mock/controls";
import { useSession } from "@/lib/auth/AuthProvider";

const STATES: { mockup: string; href: string; how: string }[] = [
  { mockup: "Main (T01)", href: "/login", how: "zalogowany? najpierw „Wyloguj”" },
  { mockup: "T01-blad", href: "/login", how: "hasło „hasło-z-literówką”" },
  { mockup: "T02-lista", href: "/patients?now=reset", how: "dane przykładowe" },
  { mockup: "T02-pusty", href: "/patients?now=reset", how: "po „Załaduj pusty zestaw”" },
  { mockup: "T03-wygenerowany", href: "/patients/new?now=reset", how: "szkic P-35 / K7M-4QX" },
  { mockup: "T03-wygasl", href: "/patients/p-12/connection?now=reset", how: "P-12, kod wygasł 16:12" },
  { mockup: "T04-konfiguracja", href: "/patients/p-27/config?now=reset", how: "" },
  { mockup: "T05-lista", href: "/patients/p-27/homework?now=reset", how: "" },
  { mockup: "T05-edycja", href: "/patients/p-27/homework/t-walk?now=reset", how: "" },
  { mockup: "T06-zablokowany", href: "/patients/p-27/session?now=2025-10-15T12:00", how: "zegar 15.10 12:00" },
  { mockup: "T06-zablokowany (P-31)", href: "/patients/p-31/session?now=reset", how: "sesja jutro" },
  { mockup: "T06-odblokowany", href: "/patients/p-27/session?now=reset", how: "przed 17:06" },
  { mockup: "T06-notes", href: "/patients/p-27/session?now=2025-10-16T17:10", how: "zegar 16.10 17:10" },
  { mockup: "T07-zakoncz", href: "/patients/p-27/config/end?now=reset", how: "" },
];

interface Snapshot {
  clock: ReturnType<typeof describeClock>;
  pending: { id: string; alias: string }[];
}

export function DevStatesScreen() {
  const { status, logout } = useSession();
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [note, setNote] = useState("");

  function refresh() {
    setSnap({ clock: describeClock(), pending: listPendingPatients() });
  }

  useEffect(() => {
    // Reads browser-only state (localStorage, sessionStorage) once after mount.
    const id = setTimeout(refresh, 0);
    return () => clearTimeout(id);
  }, []);

  return (
    <main
      style={{
        maxWidth: "880px",
        margin: "0 auto",
        padding: "32px 24px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        fontFamily: "var(--font-sans)",
      }}
    >
      <header style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <h1 className="display" style={{ margin: 0 }}>
          Stany makiet
        </h1>
        <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Zegar: {snap ? `${snap.clock.label} (${snap.clock.iso})` : "…"}
          {snap?.clock.override ? ` · nadpisany przez ?now=${snap.clock.override}` : " · domyślny"} · sesja:{" "}
          {status}
        </p>
      </header>

      <section className="t-card" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        <Button
          variant="tonal"
          onClick={() => {
            resetToDefault();
            refresh();
            setNote("Przywrócono dane przykładowe.");
          }}
        >
          Przywróć dane przykładowe
        </Button>
        <Button
          variant="tonal"
          onClick={() => {
            loadEmpty();
            refresh();
            setNote("Załadowano pusty zestaw.");
          }}
        >
          Załaduj pusty zestaw
        </Button>
        <Button
          variant="text"
          onClick={async () => {
            await logout();
            setNote("Wylogowano.");
          }}
        >
          Wyloguj
        </Button>
        <Button variant="text" href="/dev/states?now=reset" onClick={() => setTimeout(refresh, 0)}>
          Zresetuj zegar
        </Button>
        {snap?.pending.map((p) => (
          <Button
            key={p.id}
            variant="text"
            onClick={() => {
              simulatePairing(p.id);
              refresh();
              setNote(`${p.alias}: aplikacja połączona.`);
            }}
          >
            {`Symuluj połączenie aplikacji (${p.alias})`}
          </Button>
        ))}
        {note ? (
          <p className="body-sm" role="status" style={{ margin: 0, width: "100%" }}>
            {note}
          </p>
        ) : null}
      </section>

      <section className="t-card">
        {STATES.map((s) => (
          <div key={s.mockup} className="t-row">
            <Link href={s.href} className="body" style={{ flexGrow: 1 }}>
              {s.mockup}
            </Link>
            <span className="caption" style={{ color: "var(--text-secondary)" }}>
              {s.how}
            </span>
            <code className="caption">{s.href}</code>
          </div>
        ))}
      </section>
    </main>
  );
}
