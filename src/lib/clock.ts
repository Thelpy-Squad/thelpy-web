import { parseInstant } from "./time";

/**
 * The demo clock. In mock mode the app runs frozen at MOCK_NOW (Thu 16 Oct 2025, 16:31 Warsaw)
 * unless a `?now=<ISO>` override is set for this browser tab. In http mode it is the real clock.
 * Screens must read the current time only through now().
 */
export const MOCK_NOW = "2025-10-16T16:31:00+02:00";

const STORAGE_KEY = "thelpy.mock.now";
const isHttp = process.env.NEXT_PUBLIC_API_MODE === "http";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/** Reads `?now=` from the URL (storing it, or clearing it on `?now=reset`), then the stored override. */
export function getNowOverride(): string | null {
  const s = storage();
  if (!s) return null;
  const param = new URLSearchParams(window.location.search).get("now");
  if (param !== null) {
    if (param === "reset" || param === "") {
      s.removeItem(STORAGE_KEY);
      return null;
    }
    if (parseInstant(param)) {
      s.setItem(STORAGE_KEY, param);
      return param;
    }
  }
  const stored = s.getItem(STORAGE_KEY);
  return stored && parseInstant(stored) ? stored : null;
}

export function clearNowOverride(): void {
  storage()?.removeItem(STORAGE_KEY);
}

/** The current instant for UI and mock data alike. */
export function now(): Date {
  if (isHttp) return new Date();
  const override = getNowOverride();
  return (override && parseInstant(override)) || new Date(MOCK_NOW);
}
