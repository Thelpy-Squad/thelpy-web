# Thelpy – panel terapeuty (web)

Therapist web panel T01–T07. Next.js 16, React 19, TypeScript. Mock data and mock login by default.

## Run

```sh
npm install
npm run dev            # http://localhost:3000
npm run build && npm run start
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm run check:format   # Polish formatter self-check against the demo seed
```

## Demo

- Login: `m.wisniewska@centrum-spokoj.pl` / `hasło-przykładowe` (prefilled in mock mode). Any other pair shows the error state.
- The mock runs on a frozen demo clock, **Thu 16 Oct 2025 16:31 Europe/Warsaw**. Add `?now=<ISO>` to any URL to move it for this tab
  (e.g. `?now=2025-10-15T12:00`, read as Warsaw time); `?now=reset` restores the default.
- `/dev/states` links to every mockup state, shows the clock, and can restore the demo data, load an empty set, log out,
  and simulate a patient's app pairing.
- Mock data lives in `localStorage` (`thelpy.mock.v1`); the session is the `thelpy_session` cookie (guarded by `src/proxy.ts`).

## API mode

`NEXT_PUBLIC_API_MODE=mock` (default) or `http`. In `http` mode `NEXT_PUBLIC_API_URL` is the base URL; the HTTP client
(`src/lib/api/http.ts`) is a stub that lists the intended endpoints and throws `not_implemented`. See `.env.example`.

Screen implementers: read `AGENTS.md`.
