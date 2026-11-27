"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ds";
import { Dialog } from "@/components/panel";
import type { GoogleAuthInput } from "@/lib/api/types";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              width?: number | string;
              locale?: string;
            },
          ) => void;
          prompt?: () => void;
        };
      };
    };
  }
}

function parseJwt(token: string): { sub: string; email: string; given_name?: string; family_name?: string; name?: string } | null {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function GoogleSignInButton({
  onSuccess,
  onError,
  disabled,
}: {
  onSuccess: (input: GoogleAuthInput) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.google?.accounts?.id);
  });
  const [showConfigModal, setShowConfigModal] = useState(false);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

  useEffect(() => {
    if (!clientId) return;
    if (window.google?.accounts?.id) return;

    // Load Google Identity Services SDK script
    const existingScript = document.getElementById("google-gsi-script");
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => setScriptLoaded(true);
      document.body.appendChild(script);
    } else {
      existingScript.addEventListener("load", () => setScriptLoaded(true), { once: true });
    }
  }, [clientId]);

  useEffect(() => {
    if (!clientId || !scriptLoaded || !containerRef.current || !window.google?.accounts?.id) {
      return;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response: { credential: string }) => {
          if (!response.credential) {
            onError?.("Brak poświadczeń Google.");
            return;
          }
          const payload = parseJwt(response.credential);
          if (!payload || !payload.email || !payload.sub) {
            onError?.("Nie udało się odczytać profilu z tokenu Google.");
            return;
          }

          const givenName = payload.given_name || payload.name?.split(" ")[0] || "Użytkownik";
          const familyName =
            payload.family_name || payload.name?.split(" ").slice(1).join(" ") || "Google";

          onSuccess({
            googleId: payload.sub,
            email: payload.email,
            name: givenName,
            surname: familyName,
          });
        },
      });

      containerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        text: "signin_with",
        shape: "rectangular",
        width: 400,
        locale: "pl",
      });
    } catch {
      onError?.("Błąd inicjalizacji Google Sign-In.");
    }
  }, [clientId, scriptLoaded, onSuccess, onError]);

  function handleFallbackClick() {
    setShowConfigModal(true);
  }

  function handleDemoGoogleLogin() {
    setShowConfigModal(false);
    onSuccess({
      googleId: "google-oauth-demo-user-1",
      email: "marta.wisniewska@example.com",
      name: "Marta",
      surname: "Wiśniewska",
    });
  }

  return (
    <>
      <div style={{ width: "100%", display: "flex", justifyContent: "center" }}>
        {clientId ? (
          <div
            ref={containerRef}
            style={{
              width: "100%",
              minHeight: "44px",
              display: "flex",
              justifyContent: "center",
              pointerEvents: disabled ? "none" : "auto",
              opacity: disabled ? 0.6 : 1,
            }}
          />
        ) : (
          <button
            type="button"
            onClick={handleFallbackClick}
            disabled={disabled}
            style={{
              width: "100%",
              minHeight: "44px",
              boxSizing: "border-box",
              borderRadius: "8px",
              border: "1px solid var(--outline)",
              background: "var(--surface)",
              color: "var(--text-primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: 500,
              cursor: disabled ? "not-allowed" : "pointer",
              transition: "background 150ms ease, border-color 150ms ease",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          >
            <GoogleLogoIcon />
            <span>Zaloguj się przez Google</span>
          </button>
        )}
      </div>

      {showConfigModal && (
        <Dialog
          labelledBy="google-sso-title"
          describedBy="google-sso-desc"
          onClose={() => setShowConfigModal(false)}
          closeOnScrimClick
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <h2 id="google-sso-title" className="headline" style={{ margin: 0, fontSize: "20px" }}>
                Google SSO (OAuth 2.0)
              </h2>
              <p id="google-sso-desc" className="body-sm" style={{ margin: "4px 0 0", color: "var(--text-secondary)" }}>
                Logowanie jednym kliknięciem za pomocą konta Google.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px", color: "var(--text-primary)" }}>
              <p style={{ margin: 0 }}>
                Funkcja logowania Google SSO jest w pełni zintegrowana z backendem (endpoint <code>/auth/google</code>).
              </p>
              <p style={{ margin: 0 }}>
                Aby korzystać z prawdziwego okna logowania Google w przeglądarce, skonfiguruj projekt w <strong>Google Cloud Console</strong> i uzupełnij zmienną w <code>.env.local</code>:
              </p>
              <div
                style={{
                  padding: "10px 14px",
                  background: "var(--surface-muted)",
                  borderRadius: "8px",
                  fontFamily: "monospace",
                  fontSize: "12px",
                  wordBreak: "break-all",
                }}
              >
                NEXT_PUBLIC_GOOGLE_CLIENT_ID=twoj-id-klienta.apps.googleusercontent.com
              </div>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "13px" }}>
                Możesz teraz przetestować pełen proces logowania SSO za pomocą przygotowanego konta demonstracyjnego powiązanego z backendem.
              </p>
            </div>

            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", paddingTop: "8px" }}>
              <Button variant="text" onClick={() => setShowConfigModal(false)}>
                Zamknij
              </Button>
              <Button variant="filled" onClick={handleDemoGoogleLogin}>
                Zaloguj kontem demonstracyjnym
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

function GoogleLogoIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}
