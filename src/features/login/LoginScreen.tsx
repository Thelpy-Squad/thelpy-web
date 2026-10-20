"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Icon } from "@/components/ds";
import { BrandLogo, LockCaption } from "@/components/panel";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth/AuthProvider";

const ERROR_INPUT_SHADOW = "inset 0 0 0 2px var(--error)";

/** Only same-origin paths; anything else falls back to the patient list. */
function safeNext(raw: string | null): string {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/patients";
}

export function LoginScreen() {
  const { login } = useSession();
  const router = useRouter();
  const demo = api.auth.demoCredentials();
  const [email, setEmail] = useState(demo?.email ?? "");
  const [password, setPassword] = useState(demo?.password ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const r = await login(email, password);
    if (!r.ok) {
      setSubmitting(false);
      setError(true);
      return;
    }
    setError(false);
    router.replace(safeNext(new URLSearchParams(window.location.search).get("next")));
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
        <form
          onSubmit={onSubmit}
          style={{ width: "100%", maxWidth: "400px", display: "flex", flexDirection: "column", gap: "20px" }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <h1 className="headline" style={{ margin: 0 }}>
              Zaloguj się
            </h1>
            <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Konto zakłada administrator centrum.
            </p>
          </div>
          {error ? (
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
              <span>E-mail albo hasło się nie zgadzają. Sprawdź je i spróbuj jeszcze raz.</span>
            </p>
          ) : null}
          <label className="th-field">
            <span className="label">E-mail</span>
            <input
              className="th-input"
              type="email"
              autoComplete="username"
              required
              aria-invalid={error ? "true" : undefined}
              style={error ? { boxShadow: ERROR_INPUT_SHADOW } : undefined}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="th-field">
            <span className="label">Hasło</span>
            <input
              className="th-input"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={error ? "true" : undefined}
              style={error ? { boxShadow: ERROR_INPUT_SHADOW } : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <a
            href="#przypomnij"
            className="label"
            style={{
              alignSelf: "flex-start",
              minHeight: "44px",
              display: "inline-flex",
              alignItems: "center",
              color: "var(--primary)",
            }}
          >
            Nie pamiętasz hasła?
          </a>
          <Button variant="filled" type="submit" block loading={submitting} style={{ width: "100%" }}>
            Zaloguj się
          </Button>
          <LockCaption>
            {error
              ? "Po 5 nieudanych próbach logowanie zablokuje się na 15 minut."
              : "Pacjenci są widoczni w panelu tylko pod pseudonimami."}
          </LockCaption>
        </form>
      </main>
    </div>
  );
}
