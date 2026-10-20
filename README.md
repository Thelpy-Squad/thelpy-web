# Thelpy – panel terapeuty (web)

Therapist web panel T01–T07. Next.js 16, React 19, TypeScript. Mock data and mock login by default.

## Run

Requires Node 22 or newer (the smoke test uses the built-in `WebSocket`).

```sh
npm install
npm run dev            # http://localhost:3000
npm run build && npm run start      # production build; add `-- -p 3100` for another port
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm run check:format   # Polish formatter self-check against the demo seed
```

## Demo

- **Login:** `m.wisniewska@centrum-spokoj.pl` / `hasło-przykładowe` (prefilled in mock mode). Any other pair, for example
  `hasło-z-literówką`, shows the error state. Log out with the icon next to the therapist's name in the sidebar.
- **Demo clock:** the mock runs frozen at **Thu 16 Oct 2025 16:31 Europe/Warsaw** (the mockups' dates only line up in
  2025). Add `?now=<ISO>` to any URL to move the clock for this browser tab; a value without an offset is read as Warsaw
  time. The override is kept in `sessionStorage` until `?now=reset`. Examples:
  - `/patients/p-27/session?now=2025-10-15T12:00` – session view locked (day before the session)
  - `/patients/p-27/session` – unlocked (default clock)
  - `/patients/p-27/session?now=2025-10-16T17:10` – unlocked with the shared notes (visible 17:06–17:50)
- **`/dev/states`** (mock mode only) links to every mockup state, shows the current clock, and has buttons to restore the
  demo data, load an empty data set (T02 empty), log out, reset the clock and simulate a patient's app pairing.
- Mock data lives in `localStorage` (`thelpy.mock.v1`); the session is the `thelpy_session` cookie, checked by
  `src/proxy.ts` before render and by the `(panel)` layout on the client.

| Mockup | How to reach it |
|---|---|
| Main, T01-blad | `/login` logged out; submit a wrong password for the error |
| T02-lista, T02-pusty | `/patients`; for empty use `/dev/states` → "Załaduj pusty zestaw" |
| T03-wygenerowany | `/patients/new` (open draft P-35, code K7M-4QX) |
| T03-wygasl | `/patients/p-12/connection` (click P-12) |
| T04-konfiguracja, T07-zakoncz | `/patients/p-27/config`, then "Zakończ terapię" (`/config/end`) |
| T05-lista, T05-edycja | `/patients/p-27/homework`, then click "Spacer 20 minut bez telefonu" |
| T06 locked / unlocked / notes | see the `?now=` examples above |

## API mode (swap point for the real backend)

Screens never call `fetch`. They use `api` from `src/lib/api/index.ts`, which picks the implementation at build time:

- `NEXT_PUBLIC_API_MODE=mock` (default) → `createMockApi()` (`src/lib/api/mock/`, localStorage + demo clock).
- `NEXT_PUBLIC_API_MODE=http` → `createHttpApi(NEXT_PUBLIC_API_URL)` (`src/lib/api/http.ts`). It is a stub: every
  method throws `ApiError('not_implemented')`, and a comment lists the intended REST endpoints. In http mode the clock
  is the real clock, the login fields start empty and `/dev/states` returns 404.

The contract is the `ApiClient` interface in `src/lib/api/client.ts` (types in `src/lib/api/types.ts`, errors in
`src/lib/api/errors.ts`). To connect a backend, implement `ApiClient` in `http.ts`; no screen needs to change.
See `.env.example`.

## Smoke test

`scripts/smoke.mjs` drives headless Chromium over the DevTools protocol (no extra dependency) through all 13 mockup
states with real clicks: guard, login and logout, every redirect rule, T03 copy/create/regenerate, T04 save, T07 Esc,
cancel and confirm, T05 edit/create/restore, T06 by clock. For each state it checks that every text of the mockup file
is on the page, fails on console errors or hydration warnings, and saves a 1440-wide screenshot (plus dark-mode shots).

```sh
npm run build && npm run start -- -p 3100        # in one shell
node scripts/smoke.mjs --base http://localhost:3100 --out ./screens \
  --mockups <path>/thelpy-design/mockups/06-panel-terapeuty-T01-T07
```

`CHROMIUM` overrides the browser path (default `/usr/bin/chromium`). Without `--mockups` the copy check is skipped.

Screen implementers: read `AGENTS.md`.
