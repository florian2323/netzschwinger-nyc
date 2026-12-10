import { describe, it, expect } from 'vitest';
import { createRecorder, SECONDS } from '../src/game/recorder.js';

const DT = 1 / 120;
const state = (x) => ({ x, y: 100, z: 0, vx: 1, vy: 0, vz: 0 });
const input = { forward: 0, right: 1, yaw: 0.5 };

describe('Flugschreiber', () => {
  it('behaelt nur die letzten 20 s', () => {
    const rec = createRecorder(DT);
    for (let i = 0; i < 40 / DT; i++) rec.step(state(i), input, 0, null);
    const { steps } = rec.dump();
    const span = steps.at(-1)[0] - steps[0][0];
    expect(span).toBeLessThanOrEqual(SECONDS);
    expect(span).toBeGreaterThan(SECONDS - 0.1);
  });

  it('schreibt Seil, Tasten und Ereignisse mit', () => {
    const rec = createRecorder(DT);
    rec.step(state(0), input, 0.2, null);
    rec.event('shot', { hit: { x: 1, y: 2, z: 3, pole: false } });
    rec.step(state(1), input, 0.2, { x: 5, y: 120, z: 0, length: 30 });
    const data = rec.dump({ url: '?seil=a' });
    expect(data.url).toBe('?seil=a');
    expect(data.dt).toBe(DT);
    expect(data.steps[0]).toHaveLength(11); // ohne Seil
    expect(data.steps[1].slice(7, 15)).toEqual([0, 1, 0.5, 0.2, 5, 120, 0, 30]);
    expect(data.events).toEqual([{ t: data.steps[0][0], type: 'shot', hit: { x: 1, y: 2, z: 3, pole: false } }]);
  });

  it('vergisst alte Ereignisse', () => {
    const rec = createRecorder(DT);
    rec.event('shot');
    for (let i = 0; i < 30 / DT; i++) rec.step(state(i), input, 0, null);
    rec.event('release');
    expect(rec.dump().events.map((e) => e.type)).toEqual(['release']);
  });
});
