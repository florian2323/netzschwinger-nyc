// Hoerproben fuer den Schuss-Ton (Task 210, #25): rendert in Chrome ohne Fenster drei WAV-Dateien nach docs/ansicht/,
// je drei Schuesse im Abstand von 0,5 s. D ist der Ton aus dem Spiel (createSound().shot() aus src/ui/sound.js),
// B (Pfeif-Laut) und C (Gummiband) stehen hier, ohne Rauschquelle; das Spiel bleibt unveraendert.
// Alle drei sind auf dieselbe Spitze ausgesteuert (die Spielwerte sind zum Anhoeren am Laptop zu leise).
// Aufruf: node scripts/schuss-proben.mjs
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// B und C laufen als Quelltext in der Seite: keine Verweise nach aussen.
// B: „fiu“, ein reiner Ton, der in einer Zehntelsekunde von hoch nach tief rutscht
export function pfeif(ctx, at, out) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(2400, at);
  o.frequency.exponentialRampToValueAtTime(600, at + 0.1);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.05, at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.11);
  g.gain.linearRampToValueAtTime(0, at + 0.12);
  o.connect(g);
  g.connect(out);
  o.start(at);
  o.stop(at + 0.13);
}

// C: „twang“, gezupftes Gummiband: tiefer obertonreicher Ton, dessen Hoehe nach dem Zupfen auswackelt
export function twang(ctx, at, out) {
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  const pitch = Float32Array.from({ length: 128 }, (_, i) => {
    const t = (i / 127) * 0.3;
    return 170 * (1 + 0.4 * Math.exp(-t / 0.08) * Math.cos(2 * Math.PI * 18 * t));
  });
  o.frequency.setValueCurveAtTime(pitch, at, 0.3);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = 6;
  f.frequency.setValueAtTime(2500, at);
  f.frequency.exponentialRampToValueAtTime(300, at + 0.3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.05, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
  g.gain.linearRampToValueAtTime(0, at + 0.31);
  o.connect(f);
  f.connect(g);
  g.connect(out);
  o.start(at);
  o.stop(at + 0.32);
}

const RATE = 44100;
const SECONDS = 1.5;
const SHOTS = [0.05, 0.55, 1.05]; // s
const PEAK = 0.5; // Aussteuerung der Dateien (1 = voll)

// laeuft in der Seite: rendert eine Fassung und gibt die Abtastwerte zurueck
async function render(name, synth, rate, seconds, shots) {
  const off = new OfflineAudioContext(1, Math.round(rate * seconds), rate);
  if (name === 'd') {
    const { createSound } = await import('/src/ui/sound.js');
    let now = 0; // die Uhr eines Offline-Kontexts steht vor dem Rendern: fuer das Spiel selbst stellen
    const ctx = { state: 'running', sampleRate: rate, destination: off.destination, get currentTime() { return now; } };
    for (const make of ['createGain', 'createBiquadFilter', 'createBufferSource', 'createOscillator', 'createBuffer']) {
      ctx[make] = (...a) => off[make](...a);
    }
    const sound = createSound({ storage: null, makeContext: () => ctx, music: false });
    sound.unlock();
    for (const at of shots) { now = at; sound.shot(); }
  } else {
    for (const at of shots) synth(off, at, off.destination);
  }
  return Array.from((await off.startRendering()).getChannelData(0));
}

function wav(samples) {
  const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (!peak) throw new Error('Aufnahme ist still.');
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => b.writeInt16LE(Math.round((v / peak) * PEAK * 32767), 44 + i * 2));
  return { buffer: b, peak };
}

async function main() {
  const server = await createServer({ server: { port: 4319 }, logLevel: 'warn' });
  await server.listen();
  const profile = mkdtempSync(join(tmpdir(), 'netzschwinger-chrome-'));
  const chrome = spawn(process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank',
  ], { stdio: 'ignore' });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(sig, () => { chrome.kill(); process.exit(1); });
  try {
    let page;
    for (let i = 0; i < 100 && !page; i++) {
      await new Promise((r) => setTimeout(r, 200));
      try {
        const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
        page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
      } catch { /* Chrome startet noch */ }
    }
    if (!page) throw new Error('Chrome hat sich nicht gemeldet.');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
    let nextId = 1;
    const pending = new Map();
    ws.onmessage = ({ data }) => { const m = JSON.parse(data); pending.get(m.id)?.(m.result); };
    const send = (method, params = {}) => new Promise((ok) => {
      pending.set(nextId, ok);
      ws.send(JSON.stringify({ id: nextId++, method, params }));
    });
    await send('Page.enable');
    // eine Quelldatei als Seite: gleicher Ursprung wie das Spiel, ohne das Spiel zu laden
    await send('Page.navigate', { url: `${server.resolvedUrls.local[0]}src/ui/sound.js` });
    await new Promise((r) => setTimeout(r, 2000));
    for (const [name, synth] of [['b', pfeif], ['c', twang], ['d', null]]) {
      const res = await send('Runtime.evaluate', {
        expression: `(${render})(${JSON.stringify(name)}, ${synth}, ${RATE}, ${SECONDS}, ${JSON.stringify(SHOTS)})`,
        returnByValue: true, awaitPromise: true,
      });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text);
      const { buffer, peak } = wav(res.result.value);
      const file = `docs/ansicht/210-schuss-${name}.wav`;
      writeFileSync(file, buffer);
      console.log(`${file}: ${SECONDS} s, Spitze vor dem Aussteuern ${peak.toFixed(4)}`);
    }
    ws.close();
  } finally {
    const exited = new Promise((r) => chrome.once('exit', r));
    chrome.kill();
    await exited;
    await server.close();
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* Temp-Ordner */ }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
