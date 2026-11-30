// Task 18: Das Auge (1,8 m ueber den Fuessen) geraet nie in einen Quader, auch nicht unter Vorspruengen oder an Waenden.
import { describe, it, expect } from 'vitest';
import { update, PHYSICS_DT } from '../src/player/movement.js';

const EYE = 1.8;
// Dach (10 m), darueber ein Vorsprung ab 13 m (3 m Luft: man passt darunter), daneben eine hohe Wand
const city = [
  { id: 'roof', x: 0, z: 0, width: 40, depth: 40, height: 10, source: 'estimate' },
  { id: 'ledge', x: 15, z: 0, width: 10, depth: 40, base: 13, height: 10, source: 'estimate' },
  { id: 'wall', x: 40, z: 0, width: 10, depth: 40, height: 60, source: 'estimate' },
];
const START = { x: 0, y: 10, z: 0, vx: 0, vy: 0, vz: 0 };
const STILL = { forward: 0, right: 0, yaw: 0 };

const eyeInside = (s) => city.find((b) => Math.abs(s.x - b.x) < b.width / 2 && Math.abs(s.z - b.z) < b.depth / 2
  && s.y + EYE > (b.base ?? 0) && s.y + EYE < (b.base ?? 0) + b.height);

// Spielt Schritte ab und meldet den ersten, bei dem das Auge in einem Quader steckt
function firstInside(state, rope, seconds, input = STILL) {
  let s = state;
  for (let i = 0; i < Math.round(seconds / PHYSICS_DT); i++) {
    s = update(s, input, PHYSICS_DT, city, START, rope);
    const hit = eyeInside(s);
    if (hit) return `Schritt ${i}: Auge in ${hit.id} bei x ${s.x.toFixed(2)}, y ${(s.y + EYE).toFixed(2)}`;
  }
  return null;
}

describe('Kamera bleibt draussen', () => {
  it('im Flug seitlich unter den Vorsprung: der Kopf stoesst an, das Auge bleibt draussen', () => {
    expect(firstInside({ x: 5, y: 12, z: 0, vx: 15, vy: 0, vz: 0 }, null, 2)).toBeNull();
  });

  it('unter dem Vorsprung nach oben geschleudert: der Kopf stoesst an die Unterseite', () => {
    expect(firstInside({ x: 15, y: 10, z: 0, vx: 0, vy: 12, vz: 0 }, null, 2)).toBeNull();
  });

  it('Schwung am Faden unter den Vorsprung hinein', () => {
    const rope = { x: 30, y: 30, z: 0, length: Math.hypot(30 - 2, 30 - 11) };
    expect(firstInside({ x: 2, y: 11, z: 0, vx: 0, vy: 0, vz: 0 }, rope, 5)).toBeNull();
  });

  it('Schwung am Faden gegen die Wand', () => {
    const rope = { x: 35, y: 55, z: 0, length: Math.hypot(35 - 10, 55 - 30) };
    expect(firstInside({ x: 10, y: 30, z: 0, vx: 20, vy: 0, vz: 0 }, rope, 5)).toBeNull();
  });

  it('unter dem Vorsprung laufen geht, solange man hinpasst (3 m Luft)', () => {
    let s = { ...START, x: 5 };
    for (let i = 0; i < 120; i++) s = update(s, { forward: 0, right: 1, yaw: 0 }, PHYSICS_DT, city, START);
    expect(s.x).toBeGreaterThan(9); // ist unter den Vorsprung gelaufen (beginnt bei x = 10)
    expect(s.y).toBe(10);
  });
});
