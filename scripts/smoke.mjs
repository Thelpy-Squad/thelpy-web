// End-to-end smoke test: drives headless Chromium over the DevTools protocol (no extra dependency;
// Node's built-in WebSocket) through every mockup state, checks the mockup copy, collects console
// errors and saves 1440-wide screenshots.
//
// Usage: npm run build && npm run start -- -p 3100   (in another shell)
//        node scripts/smoke.mjs [--base http://localhost:3100] [--out ./screens] [--mockups <dir>]
// Env:   CHROMIUM (default /usr/bin/chromium)

import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const BASE = args.base ?? "http://localhost:3100";
const OUT = args.out ?? "./screens";
const MOCKUPS = args.mockups ?? null;
const PORT = 9300 + Math.floor(Math.random() * 500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "thelpy-smoke-"));
const chrome = spawn(
  process.env.CHROMIUM ?? "/usr/bin/chromium",
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--hide-scrollbars",
    "--lang=pl-PL",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--window-size=1440,900",
    "about:blank",
  ],
  { stdio: "ignore", env: { ...process.env, LANG: "pl_PL.UTF-8", LANGUAGE: "pl" } },
);

let targets;
for (let i = 0; i < 100 && !targets; i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  } catch {
    await sleep(100);
  }
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));

let seq = 0;
const pending = new Map();
let logs = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning", "assert"].includes(m.params.type)) {
    logs.push(`console.${m.params.type}: ` + m.params.args.map((a) => a.value ?? a.description).join(" "));
  }
  if (m.method === "Runtime.exceptionThrown") {
    const d = m.params.exceptionDetails;
    logs.push("exception: " + (d.exception?.description ?? d.text));
  }
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
    logs.push(`log.${m.params.entry.source}: ${m.params.entry.text} ${m.params.entry.url ?? ""}`);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const i = ++seq;
    pending.set(i, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error("eval: " + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
  return r.result.value;
};

await send("Runtime.enable");
await send("Page.enable");
await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
// Native date/time inputs follow the browser locale; the app is Polish.
await send("Emulation.setLocaleOverride", { locale: "pl-PL" }).catch(() => {});
// The mockups are light; Chromium otherwise follows the host's colour scheme.
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
await send("Browser.grantPermissions", {
  origin: new URL(BASE).origin,
  permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
}).catch(() => {});

// ---------- helpers ----------
const results = [];
let failures = 0;
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
}
const path = () => ev("location.pathname + location.search");
const text = () => ev("document.body.innerText");
async function settle(ms = 600) {
  // Wait until the loading placeholder is gone and the DOM is quiet.
  for (let i = 0; i < 40; i++) {
    const busy = await ev(`document.readyState !== 'complete' || document.body.innerText.includes('Wczytywanie…')`);
    if (!busy) break;
    await sleep(100);
  }
  await sleep(ms);
}
async function go(url) {
  await send("Page.navigate", { url: BASE + url });
  await sleep(300);
  await settle();
}
async function waitFor(expr, timeout = 6000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await ev(expr)) return true;
    await sleep(100);
  }
  return false;
}
async function waitPath(prefix, timeout = 6000) {
  const ok = await waitFor(`location.pathname + location.search === ${JSON.stringify(prefix)} || location.pathname === ${JSON.stringify(prefix)}`, timeout);
  await settle();
  return ok;
}
/** Real mouse click on the first visible element matching selector whose text includes `label`. */
async function click(selector, label = null) {
  const rect = await ev(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(selector)})].filter(e => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0;
    });
    const el = ${label === null ? "els[0]" : `els.find(e => ((e.innerText || '') + ' ' + (e.getAttribute('aria-label') || '')).includes(${JSON.stringify(label)}))`};
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!rect) throw new Error(`click: no element ${selector} ${label ?? ""}`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
    await send("Input.dispatchMouseEvent", { type, x: rect.x, y: rect.y, button: "left", clickCount: 1 });
  }
  await sleep(150);
}
async function typeInto(selector, value) {
  await ev(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.focus(); el.select?.(); })()`);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "a", code: "KeyA", modifiers: 2 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", modifiers: 2 });
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
  if (value) await send("Input.insertText", { text: value });
  await sleep(100);
}
async function key(k, code = k, vk = 0) {
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: vk });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk });
  await sleep(150);
}
async function shot(name, { viewport = false } = {}) {
  await ev("window.scrollTo(0, 0)");
  // Park the mouse in an empty corner so no hover state leaks into the screenshot.
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1439, y: 899 });
  await sleep(100);
  const { cssContentSize } = await send("Page.getLayoutMetrics");
  // A fixed overlay (dialog scrim) only covers the viewport, so modal states are captured at 1440×900.
  const height = viewport ? 900 : Math.max(900, Math.ceil(cssContentSize.height));
  const { data } = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: 1440, height, scale: 1 },
  });
  const file = join(OUT, `${name}.png`);
  await import("node:fs").then((fs) => fs.writeFileSync(file, Buffer.from(data, "base64")));
  return file;
}
function takeLogs() {
  const l = logs;
  logs = [];
  return l;
}

// Mockup copy extraction: text nodes plus the visible string props of x-import components.
const decode = (s) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
const norm = (s) => s.replace(/\s+/g, " ").trim();
function mockupStrings(file) {
  if (!MOCKUPS) return [];
  let html = readFileSync(join(MOCKUPS, file), "utf8");
  html = html.replace(/<head>[\s\S]*?<\/head>/, "").replace(/<helmet>[\s\S]*?<\/helmet>/g, "");
  html = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  const out = [];
  for (const m of html.matchAll(/<x-import\b[^>]*>/g)) {
    for (const a of m[0].matchAll(/\b(title|label|value|delta|caption|body|description|therapist|center)="([^"]*)"/g)) {
      if (!a[2].includes("{{")) out.push({ s: norm(decode(a[2])), attr: a[1] });
    }
  }
  for (const t of html.split(/<[^>]+>/)) {
    const s = norm(decode(t.replace(/\{\{[^}]*\}\}/g, "")));
    if (s) out.push({ s, attr: null });
  }
  return out;
}
async function copyCheck(name, file, { replace = {}, allow = [] } = {}) {
  if (!MOCKUPS) return;
  const page = norm(await text());
  const aria = norm(await ev(`[...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' | ')`));
  const missing = [];
  for (const { s: raw, attr } of mockupStrings(file)) {
    let s = raw;
    for (const [a, b] of Object.entries(replace)) s = s.split(a).join(b);
    if (allow.includes(raw) || page.includes(s) || (attr === "label" && aria.includes(s))) continue;
    missing.push(raw);
  }
  check(`${name}: mockup copy present`, missing.length === 0, missing.map((m) => JSON.stringify(m)).join(", "));
}
async function state(name, file, opts = {}) {
  await settle(400);
  await copyCheck(name, file, opts);
  const f = await shot(name, { viewport: opts.viewport });
  const l = takeLogs().filter((x) => !(opts.ignoreLogs ?? []).some((re) => re.test(x)));
  check(`${name}: no console errors`, l.length === 0, l.join(" || "));
  return f;
}
async function devButton(label) {
  await go("/dev/states?now=reset");
  await click("button", label);
  await sleep(300);
}

// ---------- run ----------
try {
  // Auth guard (logged out).
  await go("/patients/p-27/config");
  check("guard: logged-out deep link → /login?next=", (await path()) === "/login?next=%2Fpatients%2Fp-27%2Fconfig", await path());
  takeLogs();

  // T01 default.
  await state("Main", "Main.dc.html");
  check(
    "T01: demo credentials prefilled",
    await ev(`document.querySelector('input[type=email]').value === 'm.wisniewska@centrum-spokoj.pl' && document.querySelector('input[type=password]').value === 'hasło-przykładowe'`),
  );

  // T01 error.
  await typeInto("input[type=password]", "hasło-z-literówką");
  await click("button[type=submit]");
  await waitFor(`!!document.querySelector('[role=alert]')`);
  check("T01: wrong password shows alert", await ev(`!!document.querySelector('[role=alert]')`));
  check("T01: both fields aria-invalid", (await ev(`document.querySelectorAll('input[aria-invalid=true]').length`)) === 2);
  await state("T01-blad", "T01-blad.dc.html");

  // Login → back to next.
  await typeInto("input[type=password]", "hasło-przykładowe");
  await click("button[type=submit]");
  check("auth: login lands on next", await waitPath("/patients/p-27/config"), await path());
  takeLogs();

  // Fresh data and default clock.
  await devButton("Przywróć dane przykładowe");
  takeLogs();

  // T02 list.
  await go("/patients?now=reset");
  check("T02: subtitle", (await text()).includes("Czwartek, 16 października · 4 osoby, 2 w terapii"));
  await state("T02-lista", "T02-lista.dc.html");
  await go("/patients?now=2025-10-15T12:00");
  check("T02: no Dziś card off session day", !(await text()).includes("Otwórz widok sesji"));
  await go("/patients?now=reset");
  await click("a", "Otwórz widok sesji");
  check("T02: Otwórz widok sesji → session", await waitPath("/patients/p-27/session"), await path());
  takeLogs();

  // T03 generated (default seed draft P-35 / K7M-4QX).
  await go("/patients");
  await click("a", "Dodaj pacjenta");
  await waitPath("/patients/new");
  check("T03: code K7M-4QX", (await ev(`!!document.querySelector('[aria-label="Kod K7M-4QX"]')`)));
  await state("T03-wygenerowany", "T03-wygenerowany.dc.html");
  await click("button", "Kopiuj kod");
  await waitFor(`document.body.innerText.includes('Skopiowano kod')`, 2000);
  check("T03: Kopiuj kod snackbar", (await text()).includes("Skopiowano kod"));
  check("T03: clipboard holds K7M-4QX", (await ev(`navigator.clipboard.readText().catch(e => 'ERR ' + e.message)`)) === "K7M-4QX");
  takeLogs();

  // T03 expired (click P-12 in the list).
  await go("/patients");
  await click("a", "P-12");
  await waitPath("/patients/p-12/connection");
  // The expired code is P-12's own seeded code, not the mockup's K7M-4QX: its characters differ.
  await state("T03-wygasl", "T03-wygasl.dc.html", { replace: { "P-35": "P-12" }, allow: ["K", "7", "M", "4", "Q", "X"] });

  // T04 (click P-27).
  await go("/patients");
  await click("a", "P-27");
  await waitPath("/patients/p-27/config");
  await state("T04-konfiguracja", "T04-konfiguracja.dc.html");

  // T04 behaviour: toggle, add a custom section, save, reload.
  await typeInto('input[placeholder^="np. Sytuacje"]', "Sen");
  await key("Enter", "Enter", 13);
  check("T04: Enter adds a custom section", (await text()).includes("Sen") && (await ev(`!!document.querySelector('[aria-label="Usuń sekcję"]')`)));
  await click("button", "Zapisz zmiany");
  await waitFor(`document.body.innerText.includes('Zapisano zmiany')`, 3000);
  check("T04: save snackbar", (await text()).includes("Zapisano zmiany"));
  await go("/patients/p-27/config");
  check("T04: custom section persists after reload", (await ev(`!!document.querySelector('[aria-label="Usuń sekcję"]')`)));
  const removable = await ev(`document.querySelectorAll('[aria-label="Usuń sekcję"]').length`);
  await ev(`[...document.querySelectorAll('.t-row')].find(r => r.innerText.includes('Sen')).querySelector('[aria-label="Usuń sekcję"]').click()`);
  await sleep(150);
  check(
    "T04: remove custom section",
    (await ev(`document.querySelectorAll('[aria-label="Usuń sekcję"]').length`)) === removable - 1 &&
      !(await ev(`[...document.querySelectorAll('.t-row')].some(r => r.innerText.includes('Sen'))`)),
  );
  await click("button", "Zapisz zmiany");
  await sleep(500);
  takeLogs();

  // T07: open, Esc, reopen, confirm.
  await go("/patients/p-27/config");
  await click("a", "Zakończ terapię");
  await waitPath("/patients/p-27/config/end");
  check("T07: dialog open", (await ev(`!!document.querySelector('[role=dialog]')`)));
  check("T07: background inert", await ev(`document.getElementById('panel-app')?.hasAttribute('inert') ?? false`));
  check(
    "T07: save button tonal behind dialog",
    await ev(`[...document.querySelectorAll('button')].find(b => b.innerText.includes('Zapisz zmiany'))?.className.includes('tonal')`),
  );
  await state("T07-zakoncz", "T07-zakoncz.dc.html", { viewport: true });
  await key("Escape", "Escape", 27);
  check("T07: Esc closes → /config", await waitPath("/patients/p-27/config"), await path());
  await click("a", "Zakończ terapię");
  await waitPath("/patients/p-27/config/end");
  await click("[role=dialog] button", "Anuluj");
  check("T07: Anuluj closes → /config", await waitPath("/patients/p-27/config"), await path());
  await click("a", "Zakończ terapię");
  await waitPath("/patients/p-27/config/end");
  await click("[role=dialog] button", "Zakończ terapię");
  check("T07: confirm → /patients", await waitPath("/patients"), await path());
  const row27 = await ev(`[...document.querySelectorAll('tr')].find(r => r.innerText.includes('P-27'))?.innerText ?? ''`);
  check("T07: P-27 row shows Zakończona", row27.includes("Zakończona"), JSON.stringify(row27));
  check("T07: P-27 has no link", !(await ev(`[...document.querySelectorAll('a')].some(a => a.innerText.trim() === 'P-27')`)));
  await shot("T07-after-confirm-list");
  await go("/patients/p-27/config");
  check("T07: ended patient pages redirect to /patients", await waitPath("/patients"), await path());
  takeLogs();
  await devButton("Przywróć dane przykładowe");
  takeLogs();

  // T05 list (tab click).
  await go("/patients/p-27/config");
  await click("nav a", "Zadania domowe");
  await waitPath("/patients/p-27/homework");
  await state("T05-lista", "T05-lista.dc.html");
  check(
    "T05: Nowe zadanie filled on list",
    await ev(`[...document.querySelectorAll('a')].find(a => a.innerText.includes('Nowe zadanie'))?.className.includes('filled')`),
  );

  // T05 edit (click the task).
  await click("a.t-task", "Spacer 20 minut bez telefonu");
  await waitPath("/patients/p-27/homework/t-walk");
  check("T05: selected task aria-current", await ev(`document.querySelector('a.t-task[aria-current=true]')?.innerText.includes('Spacer') ?? false`));
  check(
    "T05: Nowe zadanie tonal in editor",
    await ev(`[...document.querySelectorAll('a')].find(a => a.innerText.includes('Nowe zadanie'))?.className.includes('tonal')`),
  );
  await state("T05-edycja", "T05-edycja.dc.html");

  // T05 edit + save.
  await typeInto("form input:not([type])", "Spacer 30 minut bez telefonu");
  await click("button[type=submit]", "Zapisz zadanie");
  check("T05: save returns to list", await waitPath("/patients/p-27/homework"), await path());
  check("T05: saved snackbar", (await text()).includes("Zapisano zadanie"));
  check("T05: edited title in list", (await text()).includes("Spacer 30 minut bez telefonu"));
  await shot("T05-after-edit-save");

  // T05 create (once).
  await click("a", "Nowe zadanie");
  await waitPath("/patients/p-27/homework/new");
  check("T05: new editor heading", (await text()).includes("Nowe zadanie"));
  const disabledEmpty = await ev(`document.querySelector('form button[type=submit]').disabled`);
  check("T05: save disabled on empty form", disabledEmpty === true, String(disabledEmpty));
  await shot("T05-new");
  await typeInto("form input:not([type])", "Zadzwonić do przyjaciółki");
  await click("[role=radio]", "Jednorazowe");
  await ev(`(() => { const d = document.querySelector('form input[type=date]'); if (!d) return; const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(d, '2025-10-22'); d.dispatchEvent(new Event('input', { bubbles: true })); d.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(150);
  await click("button[type=submit]", "Zapisz zadanie");
  check("T05: create returns to list", await waitPath("/patients/p-27/homework"), await path());
  check("T05: created task listed", (await text()).includes("Zadzwonić do przyjaciółki"));

  // T05 restore.
  await click("button", "Przywróć");
  await sleep(600);
  check(
    "T05: Przywróć moves done task to active",
    await ev(`[...document.querySelectorAll('a.t-task')].some(a => a.innerText.includes('Zapisać trzy rzeczy'))`),
  );
  await go("/patients/p-27/homework/t-nonexistent");
  check("T05: unknown task → list", await waitPath("/patients/p-27/homework"), await path());
  takeLogs();
  await devButton("Przywróć dane przykładowe");
  await go("/patients/p-27/homework/t-three");
  check("T05: done task id → list", await waitPath("/patients/p-27/homework"), await path());
  takeLogs();

  // T06 unlocked (tab click, default clock).
  await click("nav a", "Widok sesji");
  await waitPath("/patients/p-27/session");
  await state("T06-odblokowany", "T06-odblokowany.dc.html", { allow: [] });

  // T06 locked (clock override) and P-31.
  await go("/patients/p-27/session?now=2025-10-15T12:00");
  await state("T06-zablokowany", "T06-zablokowany.dc.html");
  await go("/patients/p-31/session?now=reset");
  const t31 = await text();
  check("T06: P-31 locked, Jutro od 00:00", t31.includes("Jutro od 00:00") && t31.includes("Widok sesji odblokuje się w piątek 17.10"));
  await shot("T06-zablokowany-P-31");

  // T06 notes.
  await go("/patients/p-27/session?now=2025-10-16T17:10");
  await state("T06-notes", "T06-notes.dc.html");
  await go("/patients/p-27/session?now=2025-10-16T17:55");
  check("T06: shared note gone after 17:50", !(await text()).includes("Notes udostępniony przez pacjentkę"));
  takeLogs();

  // T02 empty.
  await devButton("Załaduj pusty zestaw");
  await go("/patients?now=reset");
  await state("T02-pusty", "T02-pusty.dc.html");
  await devButton("Przywróć dane przykładowe");

  // T03 Gotowe → P-35 saved, next draft P-36.
  await go("/patients/new?now=reset");
  await click("button", "Gotowe");
  check("T03: Gotowe → /patients", await waitPath("/patients"), await path());
  check("T03: P-35 listed", (await text()).includes("P-35"));
  await go("/patients/new");
  const t36 = await text();
  const p36 = await ev(`document.querySelector('input.th-input')?.value`);
  check("T03: next draft P-36, 24 h 0 min", p36 === "P-36" && t36.includes("Ważny jeszcze 24 h 0 min"), `${p36} ${t36.match(/Ważny[^\n]*/)?.[0]}`);
  // Regenerate on P-12.
  await go("/patients/p-12/connection");
  await click("button", "Wygeneruj nowy");
  await waitFor(`document.body.innerText.includes('Ważny jeszcze')`, 3000);
  check("T03: Wygeneruj nowy shows active card", (await text()).includes("Ważny jeszcze 24 h 0 min"));
  takeLogs();
  await devButton("Przywróć dane przykładowe");

  // Redirect rules.
  for (const [from, to] of [
    ["/patients/p-12/config", "/patients/p-12/connection"],
    ["/patients/p-27/connection", "/patients/p-27/config"],
    ["/patients/p-08/config", "/patients"],
    ["/patients/nope/config", "/patients"],
    ["/", "/patients"],
  ]) {
    await go(from);
    check(`redirect ${from} → ${to}`, await waitPath(to), await path());
  }
  await go("/no-such-page");
  check("not-found page", (await text()).includes("Nie ma takiej strony"));
  await go("/dev/states");
  takeLogs();

  // Dark mode.
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await go("/patients?now=reset");
  await shot("T02-lista-dark");
  await go("/patients/new");
  await shot("T03-wygenerowany-dark");
  await go("/patients/p-27/session?now=2025-10-16T17:10");
  await shot("T06-notes-dark");
  await go("/patients?now=reset");
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  const darkLogs = takeLogs();
  check("dark: no console errors", darkLogs.length === 0, darkLogs.join(" || "));

  // Session survives reload; logout.
  await go("/patients");
  check("auth: session survives reload", (await path()) === "/patients");
  await click("button", "Wyloguj się");
  check("auth: logout → /login", await waitPath("/login"), await path());
  await go("/patients");
  check("auth: after logout /patients → /login", ((await path()) ?? "").startsWith("/login"), await path());
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await go("/login");
  check(
    "dark login: on-dark logo shown",
    await ev(`(() => { const d = document.querySelector('.t-logo-dark'); const l = document.querySelector('.t-logo-light'); return !!d && getComputedStyle(d).display !== 'none' && (!l || getComputedStyle(l).display === 'none'); })()`),
  );
  await shot("Main-dark");
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  takeLogs();
} catch (e) {
  check("script error", false, e.stack ?? String(e));
} finally {
  ws.close();
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}

console.log(`\n${results.length - failures} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
