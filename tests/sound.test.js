// Ton (Task 60, 181): Abbildung Tempo -> Wind und Stummschalten. Web Audio ist durch eine Attrappe ersetzt, gehoert wird nichts.
import { describe, it, expect } from 'vitest';
import { MUSIC_GAIN, MUSIC_FADE, COMIC_BPM, BASS_ROOTS, stepSeconds } from '../src/ui/music.js';
import { pfeif, twang } from '../scripts/schuss-proben.mjs';
import { createSound, windSound, loadMuted, saveMuted, WIND_FULL, WIND_MAX, WIND, CHIME, HISS_PEAK, HISS_LENGTH, HISS_ATTACK, HISS_Q } from '../src/ui/sound.js';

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
    setValueAtTime() {}, setValueCurveAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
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
  it('im Stand still, stetig steigend, nach oben begrenzt', () => {
    expect(windSound(0)).toEqual({ gain: 0, frequency: WIND.low });
    let last = windSound(0);
    for (let v = 0.1; v <= 100; v += 0.1) {
      const now = windSound(v);
      expect(now.gain).toBeGreaterThanOrEqual(last.gain);
      expect(now.frequency).toBeGreaterThanOrEqual(last.frequency);
      expect(now.gain - last.gain).toBeLessThan(0.002); // keine Spruenge
      expect(now.frequency - last.frequency).toBeLessThan(10);
      last = now;
    }
    expect(windSound(WIND_FULL)).toEqual(windSound(1000));
    expect(last).toEqual({ gain: WIND_MAX, frequency: WIND.high });
  });

  it('leise: am lautesten hoechstens 0,06 (Task 205)', () => {
    expect(WIND_MAX).toBeLessThanOrEqual(0.06);
    expect(WIND.filter).toBe('bandpass');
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

  it('Schuss: nur ein Zisch, Festmachen ist still', () => {
    const { ctx, sound } = setup();
    sound.unlock();
    ctx.started.length = 0; // die Windschleife
    sound.shot(false);
    sound.shot(true);
    expect(ctx.started).toEqual(['noise', 'noise']);
  });

  it('Zisch kurz und leise, Glocke leiser (frueher 0,12 / 0,14 s / 0,16)', () => {
    expect(HISS_LENGTH + 0.01).toBeLessThanOrEqual(0.08); // bis stop()
    expect(HISS_PEAK).toBeLessThanOrEqual(0.06);
    expect(CHIME.peak).toBeLessThan(0.16);
  });

  it('Zisch weich und luftig: Einsatz mindestens 15 ms, schmaler Bandpass (kein Snare-Knall)', () => {
    expect(HISS_ATTACK).toBeGreaterThanOrEqual(0.015);
    expect(HISS_ATTACK).toBeLessThan(HISS_LENGTH);
    expect(HISS_PEAK).toBeLessThanOrEqual(0.05);
    const { ctx, sound } = setup();
    sound.unlock();
    const before = ctx.nodes.length;
    sound.shot();
    const filter = ctx.nodes.slice(before).find((n) => n.kind === 'filter');
    expect(filter.Q.value).toBeGreaterThanOrEqual(3);
  });

  it('Aufprall und Landung haben keinen Ton', () => {
    expect(setup().sound.thud).toBeUndefined();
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

describe('Klang bei Zielen', () => {
  it('Ziel und Zieleinlauf klingen verschieden, stumm gar nicht', () => {
    const ctx = fakeContext();
    const sound = createSound({ storage: memory(), makeContext: () => ctx });
    sound.goal(); // vor dem ersten Klick: nichts
    sound.unlock();
    ctx.started.length = 0;
    sound.goal();
    expect(ctx.started).toHaveLength(CHIME.goal.length);
    ctx.started.length = 0;
    sound.finish();
    expect(ctx.started).toHaveLength(CHIME.finish.length);
    expect(CHIME.finish).not.toEqual(CHIME.goal);
    expect(sound.state().played).toEqual({ goal: 1, finish: 1 });
    sound.toggleMute();
    ctx.started.length = 0;
    sound.goal();
    sound.finish();
    expect(ctx.started).toEqual([]);
  });
});

describe('Musik (Task 194)', () => {
  const setup = (storage = memory(), options = {}) => {
    const ctx = fakeContext();
    const sound = createSound({ storage, makeContext: () => ctx, timer: () => {}, ...options });
    return { ctx, sound };
  };

  it('erst nach unlock() hoerbar; in beiden Welten zwischen Wind bei halbem Tempo und Wind am lautesten', () => {
    for (const world of ['ny', 'comic']) {
      const { sound } = setup();
      sound.world(world);
      expect(sound.state().music.gain).toBe(0);
      sound.unlock();
      const g = sound.state().music.gain;
      expect(g).toBeGreaterThanOrEqual(windSound(WIND_FULL / 2).gain);
      expect(g).toBeLessThanOrEqual(WIND_MAX);
      expect(g).toBe(MUSIC_GAIN);
    }
  });

  it('Hip-Hop-Bass auch auf kleinen Lautsprechern: kein Grundton unter 80 Hz', () => {
    for (const midi of BASS_ROOTS) expect(440 * 2 ** ((midi - 69) / 12)).toBeGreaterThanOrEqual(80);
  });

  it('Stumm setzt die Musik auf 0, Entstummen bringt sie zurueck', () => {
    const { sound } = setup();
    sound.unlock();
    sound.toggleMute();
    expect(sound.state().music.gain).toBe(0);
    sound.toggleMute();
    expect(sound.state().music.gain).toBe(MUSIC_GAIN);
    const storage = memory();
    saveMuted(true, storage); // beim naechsten Start gemerkt stumm
    const { sound: later } = setup(storage);
    later.unlock();
    expect(later.state().music.gain).toBe(0);
  });

  it('Weltwechsel tauscht die Begleitung innerhalb von 3 s', () => {
    const { sound } = setup();
    sound.world('comic'); // schon vor dem Klick gemerkt
    sound.unlock();
    expect(sound.state().music).toMatchObject({ world: 'comic', comic: 1, ny: 0 });
    sound.world('ny');
    expect(sound.state().music).toMatchObject({ world: 'ny', comic: 0, ny: 1 });
    expect(5 * MUSIC_FADE).toBeLessThanOrEqual(3); // Zeitkonstante: nach 5 mal so langer Zeit ist ueber 99 % erreicht
  });

  it('Comic-Takt zwischen 85 und 95 Schlaegen pro Minute', () => {
    expect(COMIC_BPM).toBeGreaterThanOrEqual(85);
    expect(COMIC_BPM).toBeLessThanOrEqual(95);
    expect(stepSeconds() * 4 * COMIC_BPM).toBeCloseTo(60, 6); // vier Sechzehntel = ein Schlag
  });

  it('plant Toene, mit ?musik=0 keine', () => {
    const ticking = (options) => {
      let tick;
      const ctx = fakeContext();
      const sound = createSound({ storage: memory(), makeContext: () => ctx, timer: (fn) => { tick = fn; }, ...options });
      sound.unlock();
      const before = ctx.started.length;
      tick?.();
      return ctx.started.length - before;
    };
    expect(ticking({})).toBeGreaterThan(0);
    expect(ticking({ music: false })).toBe(0);
  });
});

describe('Hoerproben fuer den Schuss (Task 210)', () => {
  it('B und C kommen ohne Rauschquelle aus', () => {
    for (const synth of [pfeif, twang]) {
      const ctx = fakeContext();
      synth(ctx, 0, ctx.destination);
      expect(ctx.started).toEqual(['tone']);
    }
  });
});
