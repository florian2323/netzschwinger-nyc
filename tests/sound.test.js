// Ton (Task 60): Abbildung Tempo -> Wind und Stummschalten. Web Audio ist durch eine Attrappe ersetzt, gehoert wird nichts.
import { describe, it, expect } from 'vitest';
import { createSound, windSound, loadMuted, impactSpeed, thudGain, WIND_FULL, WIND_MAX, WIND_STYLES, CHIME_STYLES, THUD_GAP, THUD_FULL } from '../src/ui/sound.js';
import { update, PHYSICS_DT } from '../src/player/movement.js';

function memory() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// Attrappe: merkt sich gestartete Klaenge und die Zielwerte jedes Reglers
function fakeContext() {
  const started = [];
  const nodes = [];
  const param = () => ({
    value: 0, target: null,
    setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
    setTargetAtTime(v) { this.target = v; },
  });
  const node = (kind) => {
    const n = { kind, gain: param(), frequency: param(), Q: param(), connect() {}, start() { started.push(kind); }, stop() {} };
    nodes.push(n);
    return n;
  };
  return {
    started, nodes, state: 'running', currentTime: 0, sampleRate: 100, destination: {},
    createGain: () => node('gain'), createBiquadFilter: () => node('filter'),
    createBufferSource: () => node('noise'), createOscillator: () => node('tone'),
    createBuffer: (c, length) => ({ getChannelData: () => new Float32Array(length) }),
  };
}

describe('Wind', () => {
  it.each(Object.keys(WIND_STYLES))('Variante %s: im Stand still, stetig steigend, nach oben begrenzt', (name) => {
    const style = WIND_STYLES[name];
    expect(windSound(0, style)).toEqual({ gain: 0, frequency: style.low });
    let last = windSound(0, style);
    for (let v = 0.1; v <= 100; v += 0.1) {
      const now = windSound(v, style);
      expect(now.gain).toBeGreaterThanOrEqual(last.gain);
      expect(now.frequency).toBeGreaterThanOrEqual(last.frequency);
      expect(now.gain - last.gain).toBeLessThan(0.002); // keine Spruenge
      expect(now.frequency - last.frequency).toBeLessThan(10);
      last = now;
    }
    expect(windSound(WIND_FULL, style)).toEqual(windSound(1000, style));
    expect(last).toEqual({ gain: WIND_MAX, frequency: style.high });
  });

  it('unsinniges Tempo ist still', () => {
    expect(windSound(NaN).gain).toBe(0);
    expect(windSound(-5).gain).toBe(0);
  });
});

describe('Ton', () => {
  const setup = (storage = memory()) => {
    const ctx = fakeContext();
    let made = 0;
    const sound = createSound({ storage, makeContext: () => { made++; return ctx; } });
    return { ctx, sound, storage, made: () => made };
  };

  it('vor dem ersten Klick entsteht kein Audio', () => {
    const { sound, made } = setup();
    sound.wind(20);
    sound.shot(true);
    sound.hide(true);
    expect(made()).toBe(0);
    sound.unlock();
    sound.unlock();
    expect(made()).toBe(1);
  });

  it('Schuss: Zisch, und Tock nur beim Festmachen', () => {
    const { ctx, sound } = setup();
    sound.unlock();
    ctx.started.length = 0; // die Windschleife
    sound.shot(false);
    expect(ctx.started).toEqual(['noise']);
    sound.shot(true);
    expect(ctx.started).toEqual(['noise', 'noise', 'tone']);
  });

  it('Wind geht auch bei kleinem Rest ganz auf null', () => {
    const { ctx, sound } = setup();
    sound.unlock();
    const windGain = ctx.nodes.filter((n) => n.kind === 'gain')[1].gain;
    sound.wind(30);
    expect(windGain.target).toBeGreaterThan(0);
    sound.wind(0.3);
    sound.wind(0);
    expect(windGain.target).toBe(0);
  });

  it('stumm: keine Klaenge, Gesamtlautstaerke 0, gespeichert', () => {
    const { ctx, sound, storage } = setup();
    sound.unlock();
    ctx.started.length = 0;
    expect(sound.toggleMute()).toBe(true);
    expect(ctx.nodes[0].gain.target).toBe(0);
    sound.shot(true);
    expect(ctx.started).toEqual([]);
    expect(loadMuted(storage)).toBe(true);

    const next = setup(storage); // neu geladen: bleibt stumm
    next.sound.unlock();
    expect(next.ctx.nodes[0].gain.value).toBe(0);
    expect(next.sound.toggleMute()).toBe(false);
    expect(next.ctx.nodes[0].gain.target).toBe(1);
    expect(loadMuted(storage)).toBe(false);
  });

  it('gesperrter Speicher oder Browser ohne Web Audio stoeren nicht', () => {
    const locked = { getItem() { throw new Error('nein'); }, setItem() { throw new Error('nein'); } };
    const sound = createSound({ storage: locked, makeContext: () => null });
    sound.unlock();
    sound.wind(20);
    sound.shot(true);
    expect(sound.toggleMute()).toBe(true);
  });
});

// Eine lange Wand bei x = 10 (Westseite), 100 m hoch
const wall = [{ id: 'w', x: 20, z: 0, width: 20, depth: 400, height: 100 }];
const idle = { forward: 0, right: 0, yaw: 0 };
const start = { x: 0, y: 50, z: 0, vx: 0, vy: 0, vz: 0 };

// Physik laufen lassen und je Schritt das Aufprall-Tempo sammeln
function impacts(from, seconds, buildings = wall) {
  const found = [];
  let s = from;
  for (let i = 0; i < seconds / PHYSICS_DT; i++) {
    const next = update(s, idle, PHYSICS_DT, buildings, start);
    const speed = impactSpeed(s, next);
    if (speed) found.push({ at: i * PHYSICS_DT, speed });
    s = next;
  }
  return found;
}

describe('Aufprall', () => {
  it('Anflug aufs Polster: genau ein Schlag, schneller ist lauter', () => {
    const slow = impacts({ ...start, x: -5, vx: 8 }, 2);
    const fast = impacts({ ...start, x: -5, vx: 25 }, 2);
    expect(slow).toHaveLength(1);
    expect(fast).toHaveLength(1);
    expect(thudGain(fast[0].speed)).toBeGreaterThan(thudGain(slow[0].speed));
    expect(thudGain(1000)).toBe(thudGain(THUD_FULL));
    expect(thudGain(0)).toBe(0);
  });

  it('Entlangschrammen an der Wand bleibt still', () => {
    expect(impacts({ ...start, x: 9, vx: 1, vz: 25 }, 2)).toEqual([]);
  });

  it('harte Landung auf dem Dach: ein Schlag; Sprung und Neustart: keiner', () => {
    const roof = [{ id: 'r', x: 0, z: 0, width: 20, depth: 20, height: 40 }];
    expect(impacts({ ...start, y: 60 }, 4, roof)).toHaveLength(1);
    expect(impacts({ ...start, y: 40, vy: 7 }, 3, roof)).toEqual([]);
    expect(impacts({ ...start, y: 30 }, 4, [])).toEqual([]);
  });

  it('hoechstens ein Schlag je 0,3 s', () => {
    const ctx = fakeContext();
    const sound = createSound({ storage: memory(), makeContext: () => ctx });
    sound.unlock();
    for (let i = 0; i < 120; i++) { ctx.currentTime = i * PHYSICS_DT; sound.thud(20); } // 1 s Dauerfeuer
    expect(sound.state().played.thud).toBe(Math.ceil((119 * PHYSICS_DT) / (THUD_GAP + PHYSICS_DT)));
    sound.thud(0);
    ctx.currentTime = 10;
    sound.thud(0);
    expect(sound.state().played.thud).toBeLessThanOrEqual(4);
  });
});

describe('Klang bei Zielen', () => {
  it.each(Object.keys(CHIME_STYLES))('Variante %s: Ziel und Zieleinlauf klingen verschieden, stumm gar nicht', (name) => {
    const ctx = fakeContext();
    const sound = createSound({ chime: name, storage: memory(), makeContext: () => ctx });
    sound.goal(); // vor dem ersten Klick: nichts
    sound.unlock();
    ctx.started.length = 0;
    sound.goal();
    expect(ctx.started).toHaveLength(CHIME_STYLES[name].goal.length);
    ctx.started.length = 0;
    sound.finish();
    expect(ctx.started).toHaveLength(CHIME_STYLES[name].finish.length);
    expect(CHIME_STYLES[name].finish).not.toEqual(CHIME_STYLES[name].goal);
    expect(sound.state().played).toEqual({ thud: 0, goal: 1, finish: 1 });
    sound.toggleMute();
    ctx.started.length = 0;
    sound.goal();
    sound.finish();
    sound.thud(20);
    expect(ctx.started).toEqual([]);
  });
});
