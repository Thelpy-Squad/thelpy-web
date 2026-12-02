"use client";

import type { CSSProperties } from "react";
import { Banner, Button, Icon } from "@/components/ds";
import { Pill, QrCode, useSnackbar } from "@/components/panel";
import { now } from "@/lib/clock";
import type { PairingCode } from "@/lib/api/types";
import {
  codeChars,
  formatCode,
  formatCodeExpired,
  formatCodeRemaining,
  formatCodeValidityNote,
  isCodeExpired,
} from "@/lib/format";
import { useMinuteTick } from "./useMinuteTick";

/** Card B "Kod połączenia": QR, the six-character code and the pairing actions (active, expired, or unissued). */
export function ConnectionCodeCard({
  code,
  onRegenerate,
  regenerating,
  showRegenerate = false,
  style,
}: {
  code: PairingCode | null;
  onRegenerate?: () => void;
  regenerating?: boolean;
  showRegenerate?: boolean;
  style?: CSSProperties;
}) {
  const { show } = useSnackbar();
  // Re-render each minute and read the clock again, so the pill and the expired state switch on their own.
  useMinuteTick();
  const current = now();

  if (!code) {
    return (
      <section
        className="t-card"
        aria-label="Kod połączenia"
        style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: "20px", ...style }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "12px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <h2 className="title" style={{ margin: 0 }}>
            Kod połączenia
          </h2>
          <Pill tone="primary" icon="check_circle">
            Aplikacja połączona
          </Pill>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center", flex: 1 }}>
          <div
            style={{
              position: "relative",
              padding: "12px",
              borderRadius: "12px",
              background: "#ffffff",
              boxShadow: "inset 0 0 0 1px var(--outline)",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "12px",
                background: "color-mix(in srgb, var(--background) 82%, transparent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-secondary)",
              }}
            >
              <Icon name="qr_code_2" size={48} />
            </div>
            <QrCode value="THELPY" label="Brak aktywnego kodu QR" />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: 0 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxWidth: "380px" }}>
              <p className="title-sm" style={{ margin: 0 }}>
                Brak aktywnego kodu połączenia
              </p>
              <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                Aplikacja pacjenta jest już połączona. Jeśli pacjent zmienił telefon lub chce połączyć nowe urządzenie,
                wygeneruj nowy kod QR.
              </p>
            </div>
            {onRegenerate ? (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button variant="filled" icon="refresh" loading={regenerating} onClick={onRegenerate}>
                  Wygeneruj nowy kod
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  const expired = isCodeExpired(code, current);
  const chars = codeChars(code.code);
  const codeText = formatCode(code.code);

  async function copy() {
    try {
      await navigator.clipboard.writeText(codeText);
      show("Skopiowano kod");
    } catch {
      // Clipboard unavailable: nothing to confirm.
    }
  }

  const codeRow = (
    <div
      className="t-code"
      aria-label={expired ? `Kod ${codeText}, nieaktywny` : `Kod ${codeText}`}
      style={expired ? { opacity: 0.4, textDecoration: "line-through" } : undefined}
    >
      <span className="ch">{chars[0]}</span>
      <span className="ch">{chars[1]}</span>
      <span className="ch">{chars[2]}</span>
      <span className="dash" />
      <span className="ch">{chars[3]}</span>
      <span className="ch">{chars[4]}</span>
      <span className="ch">{chars[5]}</span>
    </div>
  );

  return (
    <section
      className="t-card"
      aria-label="Kod połączenia"
      style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: "20px", ...style }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "12px",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <h2 className="title" style={{ margin: 0 }}>
          Kod połączenia
        </h2>
        {expired ? (
          <Pill tone="muted" icon="timer_off">
            {formatCodeExpired(code, current)}
          </Pill>
        ) : (
          <Pill tone="primary" icon="schedule">
            {formatCodeRemaining(code, current)}
          </Pill>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center", flex: 1 }}>
        {expired ? (
          <div
            style={{
              position: "relative",
              padding: "12px",
              borderRadius: "12px",
              background: "#ffffff",
              boxShadow: "inset 0 0 0 1px var(--outline)",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "12px",
                background: "color-mix(in srgb, var(--background) 82%, transparent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-secondary)",
              }}
            >
              <Icon name="qr_code_2" size={48} />
            </div>
            <QrCode value={code.code} label="Kod QR nieaktywny" />
          </div>
        ) : (
          <div
            style={{
              padding: "12px",
              borderRadius: "12px",
              background: "#ffffff",
              boxShadow: "inset 0 0 0 1px var(--outline)",
            }}
          >
            <QrCode value={code.code} label="Kod QR do zeskanowania w aplikacji Thelpy" />
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: 0 }}>
          {codeRow}
          {expired ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxWidth: "360px" }}>
                <p className="title-sm" style={{ margin: 0 }}>
                  Kod wygasł, zanim został użyty
                </p>
                <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  To się zdarza – kod jest ważny 24 godziny. Wygeneruj nowy i przekaż go pacjentowi. Stary przestał
                  działać.
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button variant="filled" icon="refresh" loading={regenerating} onClick={onRegenerate}>
                  Wygeneruj nowy
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="body-sm" style={{ margin: 0, color: "var(--text-secondary)", maxWidth: "340px" }}>
                {formatCodeValidityNote(code, current)}
              </p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button variant="text" icon="content_copy" onClick={copy}>
                  Kopiuj kod
                </Button>
                {showRegenerate && onRegenerate ? (
                  <Button variant="tonal" icon="refresh" loading={regenerating} onClick={onRegenerate}>
                    Wygeneruj ponownie
                  </Button>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      {expired && !showRegenerate ? (
        <Banner tone="neutral" title="Pacjent jest już zapisany">
          Na liście widnieje jako „Czeka na połączenie”. Nowy kod możesz wygenerować w każdej chwili, także na sesji.
        </Banner>
      ) : null}
    </section>
  );
}
