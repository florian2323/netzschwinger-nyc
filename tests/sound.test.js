// Ton (Task 60): Abbildung Tempo -> Wind und Stummschalten. Web Audio ist durch eine Attrappe ersetzt, gehoert wird nichts.
import { describe, it, expect } from 'vitest';
import { createSound, windSound, loadMuted, WIND_FULL, WIND_MAX, WIND_STYLES } from '../src/ui/sound.js';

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
