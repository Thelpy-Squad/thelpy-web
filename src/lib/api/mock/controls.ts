// Dev-only controls for /dev/states (mock mode). Not for screens.
import { getNowOverride, now } from "../../clock";
import { TZ, toISO } from "../../time";
import { defaultSeed, emptySeed } from "./seed";
import { loadDb, saveDb, type MockDb } from "./store";

function keepAuth(next: MockDb): MockDb {
  const prev = loadDb();
  next.authTokens = prev.authTokens;
  return next;
}

/** Restores the demo dataset (keeps you logged in). */
export function resetToDefault(): void {
  saveDb(keepAuth(defaultSeed()));
}

/** Zero patients (T02 empty state); keeps you logged in. */
export function loadEmpty(): void {
  saveDb(keepAuth(emptySeed()));
}

/** Pretends the patient's app scanned the code: pending -> active. */
export function simulatePairing(patientId: string): void {
  const db = loadDb();
  const p = db.patients.find((x) => x.id === patientId);
  if (!p || p.status !== "pending") return;
  const at = toISO(now());
  p.status = "active";
  p.appLinkedAt = at;
  const code = db.pairing[patientId];
  if (code) code.usedAt = at;
  saveDb(db);
}

export function describeClock(): { iso: string; label: string; override: string | null } {
  const d = now();
  const label = new Intl.DateTimeFormat("pl-PL", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
  return { iso: toISO(d), label, override: getNowOverride() };
}

export function listPendingPatients(): { id: string; alias: string }[] {
  return loadDb()
    .patients.filter((p) => p.status === "pending")
    .map((p) => ({ id: p.id, alias: p.alias }));
}
