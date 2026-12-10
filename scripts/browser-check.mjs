// Browserpruefung: baut das Projekt, oeffnet die Seite in Chrome ohne Fenster,
// meldet Konsolenfehler und speichert einen Screenshot.
// Aufruf: npm run check:browser [-- <screenshot.png>] [--eval "<js>"] [--query "<a=b>"]   Exit-Code 1 bei Fehlern.
// --eval fuehrt nach dem Laden JavaScript in der Seite aus (z. B. window.netzschwinger.shoot(0, -1, -1))
// und gibt das Ergebnis aus; der Screenshot entsteht danach.
// --reload laedt danach neu (gleiches Chrome-Profil, localStorage bleibt) und fuehrt dieses JavaScript im zweiten Aufruf aus.
import { build, preview } from 'vite';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CHROME_DEFAULT = {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
}[process.platform] ?? 'google-chrome';
const CHROME = process.env.CHROME_PATH ?? CHROME_DEFAULT;
const args = process.argv.slice(2);
const evalAt = args.indexOf('--eval');
const EVAL = evalAt >= 0 ? args.splice(evalAt, 2)[1] : null;
const reloadAt = args.indexOf('--reload');
const RELOAD = reloadAt >= 0 ? args.splice(reloadAt, 2)[1] : null;
const queryAt = args.indexOf('--query');
const QUERY = queryAt >= 0 ? args.splice(queryAt, 2)[1] : ''; // z. B. --query fassade=b haengt ?fassade=b an die Adresse
// Pfad mit Leerzeichen = verrutschter Aufruf (Koordinaten im Dateinamen, zweimal passiert: 113, 119)
if (args.length > 1 || /\s/.test(args[0] ?? '')) {
  console.error(`Screenshot-Pfad ungültig (Leerzeichen oder mehrere Pfade): ${args.join(' | ')}`);
  process.exit(1);
}
const SHOT = resolve(args[0] ?? 'dist/screenshot.png');
const WAIT_MS = 2000; // so lange darf die Seite rendern, bevor geprueft wird

await build({ logLevel: 'warn' });
const server = await preview({ preview: { port: 4318, strictPort: true }, logLevel: 'warn' });
const url = server.resolvedUrls.local[0];

const profile = mkdtempSync(join(tmpdir(), 'netzschwinger-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', `--window-size=${process.env.WINDOW_SIZE ?? '1000,700'}`, 'about:blank',
], { stdio: 'ignore' });
// Port 0: Chrome waehlt einen freien Port und schreibt ihn ins eigene Profil. Mit festem Port (9334) fing ein verwaister
// Chrome jede spaetere Pruefung ab (2026-12-10, zweimal). Bricht der Aufruf ab (Zeitgrenze), Chrome mitbeenden.
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(sig, () => { chrome.kill(); process.exit(1); });

const errors = [];
try {
  const target = await waitForPage();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });

  let nextId = 1;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((ok) => {
    const id = nextId++;
    pending.set(id, ok);
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(`${msg.params.entry.text} ${msg.params.entry.url ?? ''}`.trim());
  };

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: QUERY ? `${url}?${QUERY}` : url });
  await new Promise((r) => setTimeout(r, WAIT_MS));
  // unter Last (Rechnerlast ueber 5) braucht die Seite laenger als WAIT_MS: bis zu 60 s auf das Ende des Ladens warten
  for (let i = 0; i < 300; i++) {
    const res = await send('Runtime.evaluate', { expression: '!!window.netzschwinger?.readyMs', returnByValue: true });
    if (res?.result?.value) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  const run = async (label, expression) => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) errors.push(`${label}: ${res.exceptionDetails.exception?.description ?? res.exceptionDetails.text}`);
    else console.log(`${label}: ${JSON.stringify(res.result.value)}`);
    await new Promise((r) => setTimeout(r, 500));
  };
  if (EVAL) await run('--eval', EVAL);
  if (RELOAD) {
    await run('--reload vorbereiten', 'window.oldPage = true');
    await send('Page.reload');
    // warten, bis die neue Seite fertig geladen ist (hoechstens 60 s), sonst fehlt window.netzschwinger noch
    for (let i = 0; i < 300; i++) {
      const res = await send('Runtime.evaluate', { expression: '!window.oldPage && !!window.netzschwinger?.readyMs', returnByValue: true });
      if (res?.result?.value) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    await run('--reload', RELOAD);
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(SHOT, Buffer.from(shot.data, 'base64'));
  ws.close();
} finally {
  const exited = new Promise((r) => chrome.once('exit', r));
  chrome.kill();
  await exited; // erst aufraeumen, wenn Chrome nicht mehr ins Profil schreibt (sonst ENOTEMPTY auf macOS)
  await server.close();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* Profil im Temp-Ordner, raeumt das System auf */ }
}

console.log(`Seite: ${url}`);
console.log(`Screenshot: ${SHOT}`);
if (errors.length) {
  console.log(`Konsolenfehler (${errors.length}):`);
  for (const e of errors) console.log(`  - ${e}`);
  process.exitCode = 1;
} else {
  console.log('Keine Konsolenfehler.');
}

async function waitForPage() {
  for (let i = 0; i < 50; i++) {
    try {
      const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* Chrome startet noch */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Chrome hat sich nicht gemeldet.');
}
