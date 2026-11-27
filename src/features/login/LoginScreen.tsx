"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ds";
import { BrandLogo, LockCaption } from "@/components/panel";
import type { GoogleAuthInput } from "@/lib/api/types";
import { useSession } from "@/lib/auth/AuthProvider";
import { GoogleSignInButton } from "./GoogleSignInButton";

/** Only same-origin paths; anything else falls back to the patient list. */
function safeNext(raw: string | null): string {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/patients";
}

export function LoginScreen() {
  const { loginGoogle } = useSession();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  async function onGoogleSuccess(input: GoogleAuthInput) {
    setSubmitting(true);
    setGoogleError(null);
    try {
      const r = await loginGoogle(input);
      if (!r.ok) {
        setSubmitting(false);
        setGoogleError("Logowanie przez Google nie powiodło się. Spróbuj ponownie.");
        return;
      }
      router.replace(safeNext(new URLSearchParams(window.location.search).get("next")));
    } catch {
      setSubmitting(false);
      setGoogleError("Wystąpił błąd podczas logowania przez Google.");
    }
  }

  return (
    <div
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
      <section
        style={{
          flex: "1 1 480px",
          minHeight: "360px",
          boxSizing: "border-box",
          padding: "64px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "24px",
          background: "var(--primary-container)",
          color: "var(--on-primary-container)",
        }}
      >
        <BrandLogo width={200} />
        <p className="headline" style={{ margin: 0, maxWidth: "420px" }}>
          Panel dla terapeutów
        </p>
        <p className="body" style={{ margin: 0, maxWidth: "420px" }}>
          Konfiguracja aplikacji pacjenta, zadania domowe i widok sesji, który otwiera się dopiero w dniu spotkania.
        </p>
      </section>

      <main
        style={{
          flex: "999 1 560px",
          minWidth: 0,
          boxSizing: "border-box",
          padding: "64px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "400px",
            display: "flex",
            flexDirection: "column",
            gap: "24px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <h1 className="headline" style={{ margin: 0 }}>
              Zaloguj się
            </h1>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Dostęp do panelu terapeuty za pomocą konta Google SSO.
            </p>
          </div>

          {googleError ? (
            <p
              role="alert"
              className="body-sm"
              style={{
                margin: 0,
                display: "flex",
                gap: "8px",
                alignItems: "flex-start",
                padding: "12px 16px",
                borderRadius: "8px",
                background: "var(--surface)",
                color: "var(--error)",
                boxShadow: "inset 0 0 0 1px var(--error)",
              }}
            >
              <Icon name="info" size={20} />
              <span>{googleError}</span>
            </p>
          ) : null}

          <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
            <GoogleSignInButton
              onSuccess={onGoogleSuccess}
              onError={(msg) => setGoogleError(msg)}
              disabled={submitting}
            />
          </div>

          <LockCaption>
            Pacjenci są widoczni w panelu tylko pod pseudonimami.
          </LockCaption>
        </div>
      </main>
    </div>
  );
}
