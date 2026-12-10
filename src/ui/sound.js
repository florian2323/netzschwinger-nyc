// Ton (Task 60, 61, 181, Musik 194 in music.js), mit Web Audio erzeugt, ohne Dateien: sehr kurzes, leises „Zisch“ beim Seil-Schuss, leises Pfeifen
// des Winds nach Tempo, weiche Glocke bei Ziel und Zieleinlauf. Festmachen, Aufprall und Landung sind still (Florian, #1, #2).
// Der Browser erlaubt Ton erst nach einer Eingabe: unlock() beim ersten Klick. Alle Lautstaerken laufen weich an und aus
// (kein Knacken).
import { createMusic, MUSIC_GAIN } from './music.js';
const KEY = 'netzschwinger.mute';
export const WIND_FULL = 45; // m/s, ab hier wird der Wind nicht mehr lauter oder heller
export const WIND_MAX = 0.06; // lauteste Verstaerkung des Winds (1 = voll)
export const WIND = { filter: 'bandpass', low: 400, high: 1600, q: 6 }; // schmales Pfeifen
const SMOOTH = 0.1; // s, Zeitkonstante der Uebergaenge
export const HISS_PEAK = 0.05;
export const HISS_LENGTH = 0.07; // s
export const HISS_ATTACK = 0.02; // s, weicher Einsatz (ein harter Knall klang nach Snare, Florian #2)
export const HISS_Q = 4; // schmales Band statt vollem Rauschen
const NOTE_STEP = 0.09; // s zwischen den Toenen einer Tonfolge
export const CHIME = { peak: 0.1, goal: [880, 1320], finish: [523, 659, 784, 1047] }; // weiche Glocke

// Tempo in m/s -> Lautstaerke und Filterfrequenz: stetig, im Stand still, ab WIND_FULL begrenzt
export function windSound(speed) {
  const x = Math.min(1, Math.max(0, speed / WIND_FULL) || 0);
  return { gain: WIND_MAX * x * x, frequency: WIND.low + (WIND.high - WIND.low) * x };
}

export function loadMuted(storage = globalThis.localStorage) {
  try { return storage?.getItem(KEY) === '1'; } catch { return false; }
}

export function saveMuted(muted, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, muted ? '1' : '0'); } catch { /* gesperrt: gilt nur bis zum Neuladen */ }
}

export function createSound({
  storage = globalThis.localStorage,
  makeContext = () => (globalThis.AudioContext ? new globalThis.AudioContext() : null),
  music: withMusic = true, // ?musik=0 schaltet die Hintergrundmusik ab (Task 194)
  timer = (fn, ms) => globalThis.setInterval(fn, ms),
} = {}) {
  const played = { goal: 0, finish: 0 }; // fuer die Browserpruefung
  let muted = loadMuted(storage);
  let ctx = null; // entsteht erst bei unlock()
  let master, noise, windGain, windFilter, musicGain, music;
  let world = 'ny'; // Welt der Musik; vor dem ersten Klick nur gemerkt

  const source = () => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    return s;
  };
  const chain = (...nodes) => nodes.reduce((a, b) => { a.connect(b); return b; });
  // Huellkurve eines kurzen Klangs: von 0 weich hoch auf peak, dann ausklingen
  function envelope(at, peak, length, attack = 0.01) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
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
      windFilter.type = WIND.filter;
      windFilter.Q.value = WIND.q;
      windFilter.frequency.value = WIND.low;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      const loop = source();
      chain(loop, windFilter, windGain, master);
      loop.start();
      if (withMusic) {
        musicGain = ctx.createGain();
        musicGain.gain.value = 0;
        musicGain.connect(master);
        music = createMusic(ctx, musicGain, source, chain, envelope, world);
        musicGain.gain.setTargetAtTime(muted ? 0 : MUSIC_GAIN, ctx.currentTime, 0.5); // blendet weich ein
        timer(() => music.tick(muted), 100);
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  let lastSpeed = 0;
  // je Bild aufrufen; neue Werte nur bei merklicher Aenderung, damit sich keine Automationen stapeln
  function setWind(speed) {
    if (!ctx || (Math.abs(speed - lastSpeed) < 0.5 && !(speed === 0 && lastSpeed !== 0))) return;
    lastSpeed = speed;
    const { gain, frequency } = windSound(speed);
    windGain.gain.setTargetAtTime(gain, ctx.currentTime, SMOOTH);
    windFilter.frequency.setTargetAtTime(frequency, ctx.currentTime, SMOOTH);
  }

  // „Zisch“: kurzes, luftiges Rauschen in schmalem Band, das nach oben gleitet
  function hiss(at) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = HISS_Q;
    filter.frequency.setValueAtTime(3000, at);
    filter.frequency.exponentialRampToValueAtTime(7000, at + HISS_LENGTH);
    const s = source();
    chain(s, filter, envelope(at, HISS_PEAK, HISS_LENGTH, HISS_ATTACK), master);
    s.start(at);
    s.stop(at + HISS_LENGTH + 0.01);
  }

  // Seil-Schuss; ob der Faden etwas trifft, hoert man nicht
  function shot() {
    if (!ctx || muted) return;
    hiss(ctx.currentTime);
  }

  // Tonfolge; der letzte Ton klingt laenger aus
  function melody(name) {
    if (!ctx || muted) return;
    CHIME[name].forEach((frequency, i) => {
      const at = ctx.currentTime + i * NOTE_STEP;
      const length = i === CHIME[name].length - 1 ? 0.6 : 0.2;
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(frequency, at);
      chain(o, envelope(at, CHIME.peak, length), master);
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
    musicGain?.gain.setTargetAtTime(muted ? 0 : MUSIC_GAIN, ctx.currentTime, 0.02);
    if (!muted) hiss(ctx.currentTime); // hoerbare Antwort, auch wenn man gerade steht
    return muted;
  }

  // Tab im Hintergrund: die Spielschleife steht, also auch der Ton
  function hide(hidden) {
    if (!ctx) return;
    if (hidden) ctx.suspend(); else ctx.resume();
  }

  // Welt der Musik: 'ny' (ruhige Akkorde) oder 'comic' (Hip-Hop-Takt); je Bild aufrufbar, wirkt nur bei Wechsel
  function setWorld(name) {
    world = name;
    music?.setWorld(name);
  }

  return {
    unlock, world: setWorld, wind: setWind, shot, goal: () => melody('goal'), finish: () => melody('finish'), toggleMute, hide,
    state: () => ({
      muted, context: ctx?.state ?? null, played: { ...played },
      music: { gain: musicGain ? (muted ? 0 : MUSIC_GAIN) : 0, ...(music?.state() ?? {}) },
    }),
  };
}
