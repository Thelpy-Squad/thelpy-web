# AGENTS.md: contract for screen implementers (H1–H6)

Next.js 16 App Router + React 19 + TypeScript (strict). Thelpy therapist panel T01–T07, mock data, mock login.
The foundation is done. You build one package of screens. Follow every rule below exactly.

## 1. Rules (read twice)

1. **Only edit the files your package owns** (table in section 2). Every other file is read-only.
   If you need a helper, create it inside your own `src/features/<your-folder>/` and mention it in your report.
   Never edit `package.json`, `src/lib/**`, `src/components/**`, `src/styles/**`, `src/proxy.ts`, or another package's files.
2. **No new dependencies.** No Tailwind, no CSS modules, no new `.css` files, no `npm install`.
3. **Copy Polish text verbatim from the spec and the mockup.** Keep „ ” quotes, en dashes `–`, `·`, and capitalisation. Do not translate, shorten or "improve" text.
4. **Dynamic text (dates, times, plurals, weekday names, counts) comes only from `@/lib/format`.** Never build these strings yourself.
5. **Current time only through `now()` from `@/lib/clock`.** Never `new Date()` or `Date.now()` for "now".
6. **Data only through `useApi(...)` + `api` from `@/lib/api`.** Never `useEffect` + `setState` to fetch. Never touch `localStorage`.
7. Never put a `<button>` inside `<a>` or `<Link>`. A mockup `<a href><Thelpy.Button>` becomes `<Button href="/route">`.
8. Do not use `useSearchParams`. Route params: `useParams<{ taskId: string }>()`. The patient: `usePatient()`.
9. Do not run `npm run build` or `npm run dev` (they collide with the other agents).
10. Allowed feedback strings (snackbars), and no others: "Skopiowano kod", "Zapisano zmiany", "Zapisano zadanie", "Nie udało się zapisać. Spróbuj ponownie."

## 2. Folder layout and file ownership

```
src/
  app/                          routes (page.tsx / layout.tsx)
    layout.tsx  providers.tsx   root (foundation)
    login/page.tsx              H1
    (panel)/layout.tsx          auth guard + sidebar (foundation)
    (panel)/patients/page.tsx   H2
    (panel)/patients/new/page.tsx                         H3
    (panel)/patients/[patientId]/layout.tsx               PatientProvider (foundation)
    (panel)/patients/[patientId]/connection/page.tsx      H3
    (panel)/patients/[patientId]/config/layout.tsx        H4
    (panel)/patients/[patientId]/config/page.tsx          H4
    (panel)/patients/[patientId]/config/end/page.tsx      H4
    (panel)/patients/[patientId]/homework/layout.tsx      H5
    (panel)/patients/[patientId]/homework/page.tsx        H5
    (panel)/patients/[patientId]/homework/new/page.tsx    H5
    (panel)/patients/[patientId]/homework/[taskId]/page.tsx  H5
    (panel)/patients/[patientId]/session/page.tsx         H6
    dev/states/                 dev index of every mockup state (foundation)
  features/<x>/                 your screen components ('use client')
  components/ds/                design-system components (read-only)
  components/panel/             shared panel components (read-only)
  lib/                          api, clock, format, hooks, catalogs (read-only)
  styles/                       tokens.css, ds.css, panel.css (read-only)
```

| Package | Owns (create or replace completely) |
|---|---|
| H1 | `src/app/login/page.tsx`, `src/features/login/LoginScreen.tsx` |
| H2 | `src/app/(panel)/patients/page.tsx`, `src/features/patients/PatientsScreen.tsx`, `TodayCard.tsx`, `EmptyPatients.tsx` |
| H3 | `src/app/(panel)/patients/new/page.tsx`, `src/app/(panel)/patients/[patientId]/connection/page.tsx`, `src/features/connection/NewPatientScreen.tsx`, `ConnectionScreen.tsx`, `PatientDataCard.tsx`, `ConnectionCodeCard.tsx` |
| H4 | `…/[patientId]/config/layout.tsx`, `…/config/page.tsx`, `…/config/end/page.tsx`, `src/features/config/ConfigScreen.tsx`, `ConfigForm.tsx`, `NoteSectionsCard.tsx`, `SessionCalendarCard.tsx`, `EndTherapyDialog.tsx` |
| H5 | `…/[patientId]/homework/layout.tsx`, `…/homework/page.tsx`, `…/homework/new/page.tsx`, `…/homework/[taskId]/page.tsx`, `src/features/homework/HomeworkScreen.tsx`, `TaskCards.tsx`, `TaskEditorPanel.tsx` |
| H6 | `…/[patientId]/session/page.tsx`, `src/features/session/SessionScreen.tsx`, `LockedView.tsx`, `UnlockedView.tsx`, `SharedNoteCard.tsx` |

The route files you own exist now as placeholders (`// PLACEHOLDER (foundation)`, text `TODO H#`). Replace each one completely. `src/features/login/LoginScreen.tsx` is also a placeholder (a bare working form); H1 replaces it.

Your detailed build instructions are in plan section 5.2 (your package), the SPEC section for your screen, and your mockup files. Mockups win over the SPEC where they differ.

## 3. Page files vs screen files

- `page.tsx` / `layout.tsx` under `src/app` are **server components**: no `'use client'`. They export `metadata` and render your screen:
  ```tsx
  import type { Metadata } from "next";
  import { SessionScreen } from "@/features/session/SessionScreen";

  export const metadata: Metadata = { title: "Widok sesji" };

  export default function Page() {
    return <SessionScreen />;
  }
  ```
- Screen components in `src/features/<x>/` start with `"use client";`.
- Page titles: Logowanie, Pacjenci, Nowy pacjent, Kod połączenia, Konfiguracja, Zakończ terapię, Zadania domowe, Edycja zadania (also for `homework/new`), Widok sesji.
- Every panel screen renders its own `<main>` (the sidebar is already there). Use the mockup's `<main style="…">` exactly.

## 4. Imports

```ts
// Design system (markup + class names identical to the DS bundle):
import { Banner, Button, DayBarChart, EmptyState, Icon, PatientTable, StatCard,
         TaskEditor, TimeHeatmap, WidgetToggle } from "@/components/ds";
// Shared panel pieces:
import { BrandLogo, Crumb, Dialog, EmptyPatientsArt, LockCaption, PatientHeader, PatientTabs,
         Pill, QrCode, ScreenError, ScreenLoading, SessionLockedArt, useSnackbar } from "@/components/panel";
// Data:
import { api } from "@/lib/api";                       // api.patients.list(), api.homework.update(...)…
import type { HomeworkTask, PatientSummary } from "@/lib/api/types";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";  // only under /patients/[patientId]/…
import { useSession } from "@/lib/auth/AuthProvider";        // login / logout (H1)
// Time and text:
import { now } from "@/lib/clock";
import { formatTaskSchedule /* … */ } from "@/lib/format";
// Catalogs:
import { WIDGET_CATALOG } from "@/lib/catalog/widgets";
import { DEFAULT_NOTE_SECTIONS, MAX_NOTE_SECTIONS, CUSTOM_SECTION_ICON } from "@/lib/catalog/noteSections";
import { WEEKDAY_OPTIONS, FREQUENCY_OPTIONS, DEFAULT_SESSION_MINUTES } from "@/lib/catalog/schedule";
```

Read the real signatures before you code: `src/components/ds/index.ts`, `src/components/panel/*.tsx`, `src/lib/format/index.ts`, `src/lib/api/client.ts`, `src/lib/api/types.ts`.

DS additions over the original bundle (use them):
- `Button`: `href` (renders a link with button classes), `ariaLabel`, `className`, `style`. `disabled` + `href` renders an inert span.
- `Icon`: `style`. Sizes: `{{iconXs}}` = 16, `{{iconSm}}` = 20, `{{icon}}` = 24, `{{iconLg}}` = 48.
- `EmptyState`: `hideArt`.
- `PatientTable`: each row may have `href` (pass `toPatientTableRows(items, now())` as is).
- `TaskEditor`: `defaultValue`, `onSubmit(value: TaskEditorValue)`, `onCancel()`, `submitting`. Reset it by changing its `key`.
- `WidgetToggle`: `checked` + `onChange` (controlled) or `defaultChecked`.

## 5. Data: `useApi`

```ts
const { data, error, loading, reload } = useApi(() => api.homework.list(id), [id]);
if (loading && !data) return <ScreenLoading />;
if (error || !data) return <ScreenError onRetry={reload} />;
```
- `deps` are primitives (ids). `reload()` refetches and keeps the old data visible meanwhile.
- Polling: `useApi(() => api.sessions.getView(id), [id], { pollMs: 30000 })`.
- Mutations: call `await api.x.y(...)` in an event handler, then `reload()` (or `router.push`). Wrap saves in `try/catch` and show "Nie udało się zapisać. Spróbuj ponownie." on error.
- Form state that starts from loaded data: put the form in a child component and mount it with `key={config.updatedAt}` (or the task id); the child does `useState(initialFromProps)`. Never copy props into state inside `useEffect`.
- Under `/patients/[patientId]/…`, `const { patient, reload } = usePatient();` gives a `PatientSummary`: `patient.patient.id` (`"p-27"`), `patient.patient.alias` (`"P-27"`), `patient.nextSession`, `patient.sessionUnlocked`. The layout already redirects wrong statuses; you never need to.

## 6. Time: `now()`

- `now()` returns the demo clock: Thu 16 Oct 2025 16:31 Warsaw, or the `?now=` override (e.g. `?now=2025-10-15T12:00`, kept per tab; `?now=reset` clears it).
- Call `now()` inside render of a loaded screen or in handlers, and pass it to formatters: `formatPatientsSubtitle(now(), items)`.

## 7. Formatters (`@/lib/format`)

Pure functions; examples are the default-seed outputs. Pass `now()` where the signature asks for `now`.

| Use | Function → output |
|---|---|
| T02 | `formatPatientsSubtitle(now(), items)` → `Czwartek, 16 października · 4 osoby, 2 w terapii`; `formatTodayCardTitle(item)` → `Dziś o 17:00 sesja z P-27`; `toPatientTableRows(items, now())` → rows for `PatientTable` |
| T03 | `formatCode(c)` → `K7M-4QX`; `codeChars(c)` → `['K','7','M','4','Q','X']`; `isCodeExpired(code, now())`; `formatCodeRemaining(code, now())` → `Ważny jeszcze 23 h 41 min`; `formatCodeExpired(code, now())` → `Wygasł dziś o 16:12`; `formatCodeValidityNote(code, now())`; `formatSavedSubtitle(patient.patient)` → `Zapisano 15 października · czeka na połączenie aplikacji` |
| T04 | `formatPatientSubtitle(patient.patient)`; `formatScheduleTag(patient.patient.schedule)` → `Czwartki, 17:00, co tydzień`; `toSessionRows(sessions)` → `{id, icon, title, caption}[]` |
| T05 | `formatHomeworkSubtitle(tasks)`; `taskScheduleIcon(task)`; `formatTaskSchedule(task)` → `Cykliczne · pn–pt`; `formatTaskReminder(task)` → `Przypomnienie 21:30`; `formatDoneTaskMeta(task)` |
| T06 locked | `formatLockedSubtitle(now(), next)`; `formatUnlockPill(next, now())` → `Jutro od 00:00`; `formatUnlockHeadline(next)`; `formatPreviewCaption(next)` |
| T06 unlocked | `formatUnlockedSubtitle(view)`; `formatSessionLead(view.summary)`; `toStatCards(summary)`; `toDayBars(summary)`; `toHeatRows(summary)`; `DAY_LABELS`; `formatDayChartLabel(view.window)`; `HEATMAP_LABEL`; `toTaskProgressRows(summary)` → `{taskId, title, percent, label}[]`; `formatSharedAt(note)`; `formatMomentLabel(moment)` |

All outputs are checked by `npm run check:format` (do not run it unless asked; it is the foundation's test).

## 8. Styling

- Global CSS is already loaded: `tokens.css` (colour tokens, light + dark), `ds.css` (DS classes `th-*`), `panel.css` (mockup classes `t-*`).
- Use the mockup's class names as they are: `t-card`, `t-row`, `t-tag`, `t-stack`, `t-tabs`, `t-task`, `t-ticon`, `t-meta`, `t-grid`, `t-trow`, `t-prog`, `t-ghost`, `t-bar`, `t-list`, `t-code`, `th-field`, `th-input`, and the text classes `display`, `headline`, `title`, `title-sm`, `body`, `body-sm`, `label`, `caption`.
- One-off styles: copy each mockup `style="…"` into `style={{…}}` with camelCase keys and the values as strings exactly as written: `style="padding: 24px 40px 40px; flex-grow: 1"` → `style={{ padding: "24px 40px 40px", flexGrow: 1 }}`.
- Colours only as tokens: `var(--primary)`, `var(--surface)`, `var(--text-secondary)`… Hard-coded mockup colours are mapped: `#24675f` → `var(--primary)`, `#103f3a` → `var(--on-primary-container)`, `rgba(245,247,245,0.82)` → `color-mix(in srgb, var(--background) 82%, transparent)`. Exceptions kept as hex: the QR frame `#ffffff` and illustration fills.
- `class` → `className`; keep every `aria-*`, `role`, `id` from the mockup.
- `<x-import component-from-global-scope="Thelpy.X" a="b">` → `<X a="b" />` from `@/components/ds`.

## 9. Example screen (pattern to copy)

```tsx
"use client";

import { Button, Icon } from "@/components/ds";
import { LockCaption, PatientHeader, ScreenError, ScreenLoading, useSnackbar } from "@/components/panel";
import { api } from "@/lib/api";
import { now } from "@/lib/clock";
import { formatHeaderDate, formatHomeworkSubtitle } from "@/lib/format";
import { useApi } from "@/lib/hooks/useApi";
import { usePatient } from "@/lib/patient/PatientProvider";

export function ExampleScreen() {
  const { patient } = usePatient();
  const id = patient.patient.id;
  const { show } = useSnackbar();
  const { data: tasks, error, loading, reload } = useApi(() => api.homework.list(id), [id]);

  if (loading && !tasks) return <ScreenLoading />;
  if (error || !tasks) return <ScreenError onRetry={reload} />;

  return (
    <main
      style={{
        flex: "999 1 560px",
        minWidth: 0,
        boxSizing: "border-box",
        padding: "24px 40px 40px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      <PatientHeader
        subtitle={formatHomeworkSubtitle(tasks)}
        tab="homework"
        right={
          <Button variant="filled" icon="add" href={`/patients/${id}/homework/new`}>
            Nowe zadanie
          </Button>
        }
      />
      <section className="t-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <p className="body" style={{ margin: 0 }}>
          <Icon name="event" size={20} /> {formatHeaderDate(now())}
        </p>
        <Button variant="text" onClick={() => show("Zapisano zmiany")}>
          Zapisz
        </Button>
      </section>
      <LockCaption>Wykonanie zadań zobaczysz w widoku sesji, w dniu spotkania.</LockCaption>
    </main>
  );
}
```

## 10. Checks (run before you report)

```sh
cd /home/orion/Work/thelpy-web
npx tsc --noEmit                       # no errors in your files
npx eslint src/features/<x> "src/app/(panel)/patients/…/your-route"   # 0 errors, 0 warnings
```
Ignore errors in files you do not own. Lint rules to know (eslint-plugin-react-hooks 7): no synchronous `setState` inside `useEffect`, no impure calls (`Date.now()`, `Math.random()`) during render, no reading `ref.current` during render.

Report: the files you wrote, any private helper, and anything in the mockup you could not reproduce.

## 11. Demo facts

- Login: `m.wisniewska@centrum-spokoj.pl` / `hasło-przykładowe` (prefilled via `api.auth.demoCredentials()`). Any other pair fails.
- Seed: P-27 (active, session today 17:00), P-31 (active, Fri 12:00), P-12 (pending, code expired today 16:12), P-08 (ended). Open draft P-35 / `K7M4QX`.
- `/dev/states` links to every mockup state and can reset or empty the data.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
