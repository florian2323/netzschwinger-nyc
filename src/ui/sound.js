// Ton (Task 60, 61), mit Web Audio erzeugt, ohne Dateien: „Zisch“ beim Seil-Schuss, „Tock“ beim Festmachen, Wind nach Tempo,
// dumpfer Schlag bei Polster und harter Landung, Klang bei Ziel und Zieleinlauf (?klang=a: weich (Standard), b: Spielautomat).
// Der Browser erlaubt Ton erst nach einer Eingabe: unlock() beim ersten Klick. Alle Lautstaerken laufen weich an und aus
// (kein Knacken). ?ton=a: Rauschen, dumpf bis hell (Standard); ?ton=b: schmales Pfeifen.
const KEY = 'netzschwinger.mute';
export const WIND_FULL = 45; // m/s, ab hier wird der Wind nicht mehr lauter oder heller
export const WIND_MAX = 0.18; // lauteste Verstaerkung des Winds (1 = voll)
export const WIND_STYLES = {
  a: { filter: 'lowpass', low: 250, high: 2200, q: 0.7, boost: 1 },
  b: { filter: 'bandpass', low: 400, high: 1600, q: 6, boost: 2 },
};
const SMOOTH = 0.1; // s, Zeitkonstante der Uebergaenge
const TOCK_AFTER = 0.09; // s nach dem Schuss
export const WALL_MIN = 4; // m/s auf die Wand zu: darunter (Entlangschrammen) kein Schlag
export const LAND_MIN = 10; // m/s abwaerts: ein Sprung auf dem Dach (7 m/s) ist keine harte Landung
export const THUD_FULL = 30; // m/s, ab hier wird der Schlag nicht mehr lauter
export const THUD_GAP = 0.3; // s, hoechstens ein Schlag in dieser Zeit
const NOTE_STEP = 0.09; // s zwischen den Toenen einer Tonfolge
export const CHIME_STYLES = {
  a: { type: 'sine', peak: 0.16, goal: [880, 1320], finish: [523, 659, 784, 1047] }, // weiche Glocke
  b: { type: 'square', peak: 0.05, goal: [660, 990, 1320], finish: [784, 659, 784, 1047, 1319] }, // Spielautomat
};

// Aufprall-Tempo eines Physikschritts (Zustand davor und danach), 0 = nichts zu hoeren. Polster: nur beim Eintritt.
// Landung: aus schnellem Fall auf ein Dach; der Neustart auf der Strasse zaehlt nicht.
export function impactSpeed(before, after) {
  if (after.restarted) return 0;
  if (after.vy === 0 && before.vy < -LAND_MIN) return -before.vy;
  return before.cushionHit === undefined && after.cushionHit > WALL_MIN ? after.cushionHit : 0;
}

export const thudGain = (speed) => (speed > 0 ? 0.1 + 0.3 * Math.min(1, speed / THUD_FULL) : 0);

// Tempo in m/s -> Lautstaerke und Filterfrequenz: stetig, im Stand still, ab WIND_FULL begrenzt
export function windSound(speed, style = WIND_STYLES.a) {
  const x = Math.min(1, Math.max(0, speed / WIND_FULL) || 0);
  return { gain: WIND_MAX * x * x, frequency: style.low + (style.high - style.low) * x };
}

export function loadMuted(storage = globalThis.localStorage) {
  try { return storage?.getItem(KEY) === '1'; } catch { return false; }
}

export function saveMuted(muted, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, muted ? '1' : '0'); } catch { /* gesperrt: gilt nur bis zum Neuladen */ }
}

export function createSound({
  style = 'a',
  chime = 'a',
  storage = globalThis.localStorage,
  makeContext = () => (globalThis.AudioContext ? new globalThis.AudioContext() : null),
} = {}) {
  const wind = WIND_STYLES[style] ?? WIND_STYLES.a;
  const notes = CHIME_STYLES[chime] ?? CHIME_STYLES.a;
  const played = { thud: 0, goal: 0, finish: 0 }; // fuer die Browserpruefung
  let lastThud = -Infinity;
  let muted = loadMuted(storage);
  let ctx = null; // entsteht erst bei unlock()
  let master, noise, windGain, windFilter;

  const source = () => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    return s;
  };
  const chain = (...nodes) => nodes.reduce((a, b) => { a.connect(b); return b; });
  // Huellkurve eines kurzen Klangs: von 0 weich hoch auf peak, dann ausklingen
  function envelope(at, peak, length) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    g.gain.linearRampToValueAtTime(0, at + length + 0.01);
    return g;
  }

  function unlock() {
    if (!ctx) {
      ctx = makeContext();
      if (!ctx) return; // Browser ohne Web Audio: Spiel bleibt still
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      windFilter = ctx.createBiquadFilter();
      windFilter.type = wind.filter;
      windFilter.Q.value = wind.q;
      windFilter.frequency.value = wind.low;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      const loop = source();
      chain(loop, windFilter, windGain, master);
      loop.start();
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  let lastSpeed = 0;
  // je Bild aufrufen; neue Werte nur bei merklicher Aenderung, damit sich keine Automationen stapeln
  function setWind(speed) {
    if (!ctx || (Math.abs(speed - lastSpeed) < 0.5 && !(speed === 0 && lastSpeed !== 0))) return;
    lastSpeed = speed;
    const { gain, frequency } = windSound(speed, wind);
    windGain.gain.setTargetAtTime(gain * wind.boost, ctx.currentTime, SMOOTH);
    windFilter.frequency.setTargetAtTime(frequency, ctx.currentTime, SMOOTH);
  }

  // „Zisch“: kurzes Rauschen, dessen Tonlage nach oben schiesst
  function hiss(at) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.5;
    filter.frequency.setValueAtTime(1500, at);
    filter.frequency.exponentialRampToValueAtTime(6000, at + 0.12);
    const s = source();
    chain(s, filter, envelope(at, 0.12, 0.14), master);
    s.start(at);
    s.stop(at + 0.16);
  }

  // „Tock“: tiefer, schnell fallender Ton
  function tock(at) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(320, at);
    o.frequency.exponentialRampToValueAtTime(110, at + 0.08);
    chain(o, envelope(at, 0.25, 0.09), master);
    o.start(at);
    o.stop(at + 0.11);
  }

  // Seil-Schuss; attached: der Faden hat etwas getroffen
  function shot(attached) {
    if (!ctx || muted) return;
    hiss(ctx.currentTime);
    if (attached) tock(ctx.currentTime + TOCK_AFTER);
  }

  // Schlag nach Aufprall-Tempo (impactSpeed): tiefer, kurzer Ton
  function thud(speed) {
    if (!ctx || muted || !(speed > 0) || ctx.currentTime - lastThud < THUD_GAP) return;
    const at = lastThud = ctx.currentTime;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(130, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.15);
    chain(o, envelope(at, thudGain(speed), 0.18), master);
    o.start(at);
    o.stop(at + 0.2);
    played.thud++;
  }

  // Tonfolge; der letzte Ton klingt laenger aus
  function melody(name) {
    if (!ctx || muted) return;
    notes[name].forEach((frequency, i) => {
      const at = ctx.currentTime + i * NOTE_STEP;
      const length = i === notes[name].length - 1 ? 0.6 : 0.2;
      const o = ctx.createOscillator();
      o.type = notes.type;
      o.frequency.setValueAtTime(frequency, at);
      chain(o, envelope(at, notes.peak, length), master);
      o.start(at);
      o.stop(at + length + 0.02);
    });
    played[name]++;
  }

  function toggleMute() {
    muted = !muted;
    saveMuted(muted, storage);
    if (!ctx) return muted;
    master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
    if (!muted) tock(ctx.currentTime); // hoerbare Antwort, auch wenn man gerade steht
    return muted;
  }

  // Tab im Hintergrund: die Spielschleife steht, also auch der Ton
  function hide(hidden) {
    if (!ctx) return;
    if (hidden) ctx.suspend(); else ctx.resume();
  }

  return {
    unlock, wind: setWind, shot, thud, goal: () => melody('goal'), finish: () => melody('finish'), toggleMute, hide,
    state: () => ({ muted, context: ctx?.state ?? null, played: { ...played } }),
  };
}
