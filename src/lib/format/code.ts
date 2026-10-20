import type { PairingCode } from "../api/types";
import { relativeDay } from "./dates";
import { dateOf, ddmm, hm } from "./polish";

/** 'K7M4QX' -> 'K7M-4QX' */
export function formatCode(code: string): string {
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/** 'K7M4QX' -> ['K','7','M','4','Q','X'] */
export function codeChars(code: string): string[] {
  return code.split("");
}

export function isCodeExpired(code: PairingCode, now: Date): boolean {
  return now.getTime() >= new Date(code.expiresAt).getTime();
}

/** 'Ważny jeszcze 23 h 41 min' / 'Ważny jeszcze 41 min' */
export function formatCodeRemaining(code: PairingCode, now: Date): string {
  const minutes = Math.max(0, Math.floor((new Date(code.expiresAt).getTime() - now.getTime()) / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `Ważny jeszcze ${h} h ${m} min` : `Ważny jeszcze ${m} min`;
}

/** 'Wygasł dziś o 16:12' / 'Wygasł wczoraj o 16:12' / 'Wygasł 14.10 o 16:12' */
export function formatCodeExpired(code: PairingCode, now: Date): string {
  const date = dateOf(code.expiresAt);
  const rel = relativeDay(date, now);
  const when = rel === "today" ? "dziś" : rel === "yesterday" ? "wczoraj" : ddmm(date);
  return `Wygasł ${when} o ${hm(code.expiresAt)}`;
}

/** 'Pacjent może zeskanować QR albo przepisać kod. Kod działa tylko raz i do jutra, 16:12.' */
export function formatCodeValidityNote(code: PairingCode, now: Date): string {
  const date = dateOf(code.expiresAt);
  const time = hm(code.expiresAt);
  const rel = relativeDay(date, now);
  const until =
    rel === "today" ? `dziś do ${time}` : rel === "tomorrow" ? `do jutra, ${time}` : `do ${ddmm(date)}, ${time}`;
  return `Pacjent może zeskanować QR albo przepisać kod. Kod działa tylko raz i ${until}.`;
}
