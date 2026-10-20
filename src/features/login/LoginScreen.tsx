"use client";

// PLACEHOLDER (foundation): a bare working login so the foundation can be verified.
// Package H1 replaces this whole file with the T01 screen.
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ds/Button";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth/AuthProvider";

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
    setSubmitting(false);
    if (!r.ok) {
      setError(true);
      return;
    }
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/patients");
  }

  return (
    <main style={{ padding: "64px 24px", display: "flex", justifyContent: "center" }}>
      <form onSubmit={onSubmit} style={{ width: "100%", maxWidth: "400px", display: "flex", flexDirection: "column", gap: "20px" }}>
        <h1 className="headline" style={{ margin: 0 }}>
          Zaloguj się
        </h1>
        {error ? (
          <p role="alert" className="body-sm" style={{ margin: 0, color: "var(--error)" }}>
            E-mail albo hasło się nie zgadzają. Sprawdź je i spróbuj jeszcze raz.
          </p>
        ) : null}
        <label className="th-field">
          <span className="label">E-mail</span>
          <input className="th-input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="th-field">
          <span className="label">Hasło</span>
          <input className="th-input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <Button variant="filled" type="submit" block loading={submitting}>
          Zaloguj się
        </Button>
      </form>
    </main>
  );
}
