// Geist der Bestzeit: nur eine bessere Zeit ersetzt den Weg, Abspielen trifft die Lagen, Unbrauchbares ergibt keinen Geist.
import { describe, it, expect } from 'vitest';
import { createGhostRun, loadGhost, ghostPose, SAMPLE, MAX_SAMPLES } from '../src/game/ghost.js';

const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
};
const DT = 1 / 120;
// Flug auf einer bekannten Bahn (Rennzeit t -> Lage); height unterscheidet zwei Laeufe
const where = (t, height) => ({ x: 30 * t, y: height + 5 * Math.sin(t), z: -2 * t });

// ein Rennen wie createRace: time waechst, done am Ende, best haelt die kleinste Zeit
function fly(storage, seconds, height, best) {
  const race = { time: 0, done: false, best: best ?? null };
  const run = createGhostRun('midtown', race, storage);
  run.step(where(0, height));
  const steps = Math.round(seconds / DT);
  for (let i = 1; i <= steps; i++) {
    race.time += DT;
    if (i === steps) { race.done = true; race.best = Math.min(race.best ?? Infinity, race.time); }
    run.step(where(race.time, height));
  }
  run.step(where(race.time + 1, height)); // nach dem Zieleinlauf wird nichts mehr geschrieben
  return { time: race.time, run };
}

describe('Geist der Bestzeit', () => {
  it('Abspielen trifft die aufgezeichneten Lagen, auch am Ende', () => {
    const storage = memory();
    const { time } = fly(storage, 12.345, 100);
    const ghost = loadGhost('midtown', storage);
    expect(ghost.time).toBe(time);
    for (const t of [0, SAMPLE, 1, 5.5, 11, time]) {
      const pose = ghostPose(ghost, t), real = where(t, 100);
      for (const k of ['x', 'y', 'z']) expect(pose[k], `${k} bei ${t}`).toBeCloseTo(real[k], 1);
    }
    expect(ghostPose(ghost, 6.05).x).toBeCloseTo(30 * 6.05, 1); // zwischen zwei Lagen
    expect(ghostPose(ghost, 6).vx).toBeCloseTo(30, 0);
    expect(ghostPose(ghost, time + 0.1)).toBeNull();
    expect(ghostPose(null, 1)).toBeNull();
  });

  it('nur eine bessere Zeit ersetzt den Weg; der naechste Versuch fliegt gegen ihn', () => {
    const storage = memory();
    const first = fly(storage, 10, 100);
    expect(first.run.ghost).toBeNull(); // im ersten Lauf noch kein Geist
    fly(storage, 11, 200, first.time); // langsamer
    expect(loadGhost('midtown', storage).points[1]).toBe(100);
    const fast = fly(storage, 9, 300, first.time);
    expect(fast.run.ghost.time).toBe(first.time);
    expect(loadGhost('midtown', storage).points[1]).toBe(300);
    expect(loadGhost('midtown', storage).time).toBe(fast.time);
    expect(loadGhost('kurz', storage)).toBeNull(); // je Strecke
  });

  it('Neustart im Rennen verwirft den bisherigen Weg', () => {
    const storage = memory();
    const race = { time: 0, done: false, best: null };
    const run = createGhostRun('midtown', race, storage);
    run.step(where(0, 100));
    for (let i = 0; i < 120; i++) { race.time += DT; run.step(where(race.time, 100)); }
    race.time = 0;
    run.step(where(0, 200));
    for (let i = 0; i < 60; i++) { race.time += DT; race.done = i === 59; run.step(where(race.time, 200)); }
    const ghost = loadGhost('midtown', storage);
    expect(ghost.points.length / 3).toBe(6);
    expect(ghost.points.filter((_, i) => i % 3 === 1).every((y) => y >= 200)).toBe(true);
  });

  it('kaputte oder zu grosse Daten ergeben keinen Geist', () => {
    const good = { version: 1, time: 0.2, points: [0, 0, 0, 1, 1, 1, 2, 2, 2] };
    const read = (text) => loadGhost('midtown', { getItem: () => text });
    expect(read(JSON.stringify(good))).not.toBeNull();
    const long = { version: 1, time: MAX_SAMPLES * SAMPLE, points: new Array((MAX_SAMPLES + 1) * 3).fill(1) };
    for (const bad of [null, '{kaputt', 'null', '[1]', JSON.stringify(long),
      ...[{ version: 2 }, { time: -1 }, { time: 50 }, { points: 'x' }, { points: [1, 2] }, { points: [0, 0, 0, 1, null, 1, 2, 2, 2] }]
        .map((change) => JSON.stringify({ ...good, ...change }))]) {
      expect(read(bad), String(bad).slice(0, 80)).toBeNull();
    }
    expect(loadGhost('midtown', { getItem: () => { throw new Error('gesperrt'); } })).toBeNull();
  });

  it('ein zu langer neuer Bestlauf entfernt den alten, langsameren Weg', () => {
    const storage = memory();
    fly(storage, 5, 100);
    fly(storage, MAX_SAMPLES * SAMPLE + 1, 200, 10000);
    expect(loadGhost('midtown', storage)).toBeNull();
  });
});
