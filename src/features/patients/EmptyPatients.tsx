"use client";

import { EmptyState } from "@/components/ds";
import { EmptyPatientsArt, LockCaption } from "@/components/panel";

/** Empty patient list: the mockup's own illustration plus the EmptyState text (no second leaf). */
export function EmptyPatients() {
  return (
    <>
      <section
        style={{
          flexGrow: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 24px",
          borderRadius: "24px",
          background: "var(--surface)",
          boxShadow: "inset 0 0 0 1px var(--outline)",
        }}
      >
        <div
          style={{
            maxWidth: "480px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "8px",
            textAlign: "center",
          }}
        >
          <EmptyPatientsArt />
          <EmptyState
            hideArt
            title="Nie masz jeszcze pacjentów"
            body="Dodaj pierwszą osobę pod pseudonimem. Dostaniesz jednorazowy kod, który pacjent wpisze w aplikacji Thelpy na pierwszej sesji."
          />
        </div>
      </section>
      <LockCaption>W panelu nie podajesz imion, nazwisk ani numerów telefonu.</LockCaption>
    </>
  );
}
