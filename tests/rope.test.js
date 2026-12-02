import { describe, it, expect } from 'vitest';
import { constrain, reel, MIN_LENGTH, swingPush, releaseBoost, takeUp, TAKE_UP_MIN, SWING_PUSH, SWING_MAX_SPEED, SWING_HEADROOM, SWING_HEADROOM_SHARE, RELEASE_BOOST, HELP_CAP } from '../src/physics/rope.js';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';
import { G } from '../src/physics/gravity.js';

const STILL = { forward: 0, right: 0, yaw: 0 };
const START = { x: 0, y: 381, z: 0, vx: 0, vy: 0, vz: 0 };
// Pendel hoch in der Luft, ohne Gebaeude: Einhaengepunkt 1000 m hoch
const pendulum = (length, angle) => ({
  rope: { x: 0, y: 1000, z: 0, length },
  state: { x: length * Math.sin(angle), y: 1000 - length * Math.cos(angle), z: 0, vx: 0, vy: 0, vz: 0 },
});
const swing = (state, rope, seconds) => {
  const seen = [state];
  let s = state;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    s = update(s, STILL, DT, [], START, rope);
    seen.push(s);
  }
  return seen;
};
const dist = (s, r) => Math.hypot(s.x - r.x, s.y - r.y, s.z - r.z);
const energy = (s) => G * s.y + (s.vx ** 2 + s.vy ** 2 + s.vz ** 2) / 2;

describe('constrain', () => {
  const rope = { x: 0, y: 10, z: 0, length: 5 };

  it('lockeres Seil: nichts passiert', () => {
    const s = { x: 0, y: 7, z: 0, vx: 1, vy: -2, vz: 0 };
    expect(constrain(s, rope)).toEqual(s);
  });

  it('gespannt: zurueck auf die Laenge, Geschwindigkeit nach aussen weg, quer bleibt', () => {
    const s = constrain({ x: 0, y: 4, z: 0, vx: 3, vy: -2, vz: 0 }, rope);
    expect(dist(s, rope)).toBeCloseTo(5, 9);
    expect(s.vy).toBeCloseTo(0, 9);
    expect(s.vx).toBe(3);
  });

  it('nur Zug, kein Druck: Bewegung zum Einhaengepunkt hin bleibt', () => {
    const s = constrain({ x: 0, y: 4, z: 0, vx: 0, vy: 2, vz: 0 }, rope);
    expect(s.vy).toBe(2);
  });
});

describe('Pendel', () => {
  it('haelt die Fadenlaenge', () => {
    const { rope, state } = pendulum(50, Math.PI / 4);
    for (const s of swing(state, rope, 20)) expect(dist(s, rope)).toBeLessThanOrEqual(50 + 1e-9);
  });

  it('verliert hoechstens wenige Prozent Energie in 20 s', () => {
    const { rope, state } = pendulum(50, Math.PI / 4);
    const seen = swing(state, rope, 20);
    const lowest = 1000 - 50;
    const e0 = energy(state) - G * lowest;
    const e1 = energy(seen.at(-1)) - G * lowest;
    expect(e1 / e0).toBeGreaterThan(0.97);
    expect(e1 / e0).toBeLessThanOrEqual(1 + 1e-6);
  });

  it('Schwingungsdauer etwa 2*pi*sqrt(L/g) bei kleinem Ausschlag', () => {
    const L = 20;
    const { rope, state } = pendulum(L, 0.1);
    const seen = swing(state, rope, 30);
    const crossings = [];
    for (let i = 1; i < seen.length; i++) {
      if (seen[i - 1].x > 0 && seen[i].x <= 0) crossings.push(i * DT); // Durchgang von + nach -
    }
    const period = (crossings.at(-1) - crossings[0]) / (crossings.length - 1);
    expect(period).toBeCloseTo(2 * Math.PI * Math.sqrt(L / G), 1);
  });

  it('nach dem Loesen fliegt man mit dem Schwung weiter', () => {
    const { rope, state } = pendulum(50, Math.PI / 4);
    const bottom = swing(state, rope, 2.4).reduce((a, b) => (b.y < a.y ? b : a)); // tiefster Punkt
    expect(bottom.vx).toBeLessThan(-10);
    const free = update(bottom, STILL, DT, [], START, null);
    expect(free.x).toBeCloseTo(bottom.x + bottom.vx * DT, 9);
  });
});

describe('Seil einholen (reel)', () => {
  const anchor = { x: 0, y: 100, z: 0, length: 50 };
  const swinging = { x: 0, y: 50, z: 0, vx: 10, vy: 0, vz: 0 }; // unten am Pendel, 10 m/s quer

  it('macht das Seil 5 % kuerzer und hebt die Figur', () => {
    const { state, rope } = reel(swinging, anchor, 0.95);
    expect(rope.length).toBeCloseTo(47.5, 6);
    expect(state.y).toBeCloseTo(52.5, 6);
  });

  it('erhaelt den Drehimpuls: Tempo quer zum Seil steigt um L_alt / L_neu', () => {
    const { state } = reel(swinging, anchor, 0.95);
    expect(state.vx).toBeCloseTo(10 / 0.95, 6);
    expect(state.vy).toBeCloseTo(0, 6);
  });

  it('gewinnt Energie (Hoehe und Tempo), wie beim Schwungholen', () => {
    const energy = (s) => 9.81 * s.y + 0.5 * (s.vx ** 2 + s.vy ** 2 + s.vz ** 2);
    const { state } = reel(swinging, anchor, 0.95);
    expect(energy(state)).toBeGreaterThan(energy(swinging));
  });

  it('lockeres Seil wird nur kuerzer, die Figur bleibt, wo sie ist', () => {
    const near = { ...swinging, y: 90 };
    const { state, rope } = reel(near, anchor, 0.95);
    expect(state).toEqual(near);
    expect(rope.length).toBeCloseTo(47.5, 6);
  });

  it('nie kuerzer als MIN_LENGTH', () => {
    const { rope } = reel({ ...swinging, y: 97 }, { ...anchor, length: 3.1 }, 0.5);
    expect(rope.length).toBe(MIN_LENGTH);
  });
});

describe('Schwingen mit Einholen', () => {
  // Pendel unter einem hohen Punkt, ohne Gebaeude im Weg; tief unten startet man, Neustart waere y <= 0
  const START = { x: 0, y: 500, z: 0, vx: 0, vy: 0, vz: 0 };
  const STILL = { forward: 0, right: 0, yaw: 0 };
  function highest(reelEvery) {
    let s = { x: -40, y: 200, z: 0, vx: 0, vy: 0, vz: 0 };
    let rope = { x: 0, y: 260, z: 0, length: Math.hypot(40, 60) };
    let top = -Infinity;
    for (let i = 1; i <= Math.round(8 / DT); i++) {
      if (reelEvery && i % Math.round(reelEvery / DT) === 0) ({ state: s, rope } = reel(s, rope, 0.95));
      s = update(s, STILL, DT, [], START, rope);
      if (i * DT > 1) top = Math.max(top, s.y); // nach dem ersten Durchschwingen
    }
    return top;
  }

  it('wer beim Schwingen einholt, kommt hoeher als ohne', () => {
    expect(highest(0.5)).toBeGreaterThan(highest(null) + 10);
  });
});

describe('Schwung-Zug', () => {
  const swingWith = (state, rope, seconds, accel) => {
    let s = state;
    const seen = [s];
    for (let i = 0; i < Math.round(seconds / DT); i++) { s = update(s, STILL, DT, [], START, rope, { swing: accel }); seen.push(s); }
    return seen;
  };

  it('ohne Zug wird das Pendel nicht hoeher, mit Zug schon', () => {
    const { rope, state } = pendulum(20, Math.PI / 4);
    const top = (seen) => Math.max(...seen.slice(400).map((s) => s.y));
    expect(top(swingWith(state, rope, 10, 0))).toBeLessThanOrEqual(state.y + 1e-6);
    expect(top(swingWith(state, rope, 10, SWING_PUSH))).toBeGreaterThan(state.y + 2);
  });

  it('schneller als SWING_MAX_SPEED macht der Zug nicht', () => {
    const rope = { x: 0, y: 1000, z: 0, length: 20 };
    const s = swingPush({ x: 0, y: 980, z: 0, vx: SWING_MAX_SPEED, vy: 0, vz: 0 }, rope, DT);
    expect(s.vx).toBe(SWING_MAX_SPEED);
  });

  it('kein Mondsprung: der Zug traegt hoechstens einen Teil der Seillaenge ueber den Einhaengepunkt', () => {
    // 88 m Seil wie im gemessenen Fall; frueher wuchs das Tempo bis 40 m/s und man flog bis 83 m ueber den Punkt
    const { rope, state } = pendulum(88, Math.PI / 6);
    const seen = swingWith(state, rope, 30, SWING_PUSH);
    const reach = Math.max(...seen.map((s) => s.y + (s.vx ** 2 + s.vy ** 2 + s.vz ** 2) / (2 * G)));
    expect(reach).toBeLessThan(rope.y + SWING_HEADROOM_SHARE * 88 + 0.5); // gut 26 m statt bis zu 83 m
    expect(reach).toBeGreaterThan(rope.y + SWING_HEADROOM); // relativ: langes Seil, mehr als die Mindesthoehe
  });

  it('wirkt nur gespannt unter dem Einhaengepunkt', () => {
    const rope = { x: 0, y: 1000, z: 0, length: 20 };
    const slack = { x: 0, y: 990, z: 0, vx: 5, vy: 0, vz: 0 };
    expect(swingPush(slack, rope, DT)).toEqual(slack);
    const above = { x: 0, y: 1020, z: 0, vx: 5, vy: 0, vz: 0 };
    expect(swingPush(above, { ...rope, y: 1000, length: 20 }, DT)).toEqual(above);
  });
});

describe('Sprung beim Loslassen', () => {
  it('beim Steigen: feste Hoehe nach oben (RELEASE_BOOST m), Schub in Flugrichtung, langsam wie schnell gleich viel', () => {
    const up = (vy) => (releaseBoost({ x: 0, y: 0, z: 0, vx: 10, vy, vz: 0 }).vy ** 2 - vy * vy) / (2 * G);
    expect(up(3)).toBeCloseTo(RELEASE_BOOST, 6);
    expect(up(40)).toBeCloseTo(RELEASE_BOOST, 6); // frueher +4 m/s: bei 40 m/s gut 17 m statt 2 m
    const s = releaseBoost({ x: 0, y: 0, z: 0, vx: 10, vy: 3, vz: 0 });
    expect(s.vx).toBeCloseTo(10 + RELEASE_BOOST * 0.6, 9);
    expect(s.vz).toBe(0);
  });

  it('beim Fallen: nichts', () => {
    const s = { x: 0, y: 0, z: 0, vx: 10, vy: -3, vz: 0 };
    expect(releaseBoost(s)).toEqual(s);
  });
});

describe('Lockeres Seil nachgreifen', () => {
  // Schneller waagerechter Flug auf einen Mast vor und ueber einem zu (Florians Fall): Seil wird locker
  const fly = (withTakeUp) => {
    let rope = { x: 0, y: 1000, z: 0, length: 0 };
    let s = { x: -60, y: 990, z: 0, vx: 40, vy: 0, vz: 0 };
    rope.length = Math.hypot(s.x - rope.x, s.y - rope.y, s.z - rope.z);
    let lowest = s.y;
    for (let i = 0; i < 3 / DT; i++) {
      if (withTakeUp) rope = takeUp(s, rope);
      s = update(s, STILL, DT, [], START, rope);
      lowest = Math.min(lowest, s.y);
    }
    return { lowest, rope };
  };

  it('ohne Nachgreifen faellt man tief, mit bleibt das Seil gespannt und man schwingt', () => {
    const without = fly(false);
    const withIt = fly(true);
    expect(990 - without.lowest).toBeGreaterThan(30); // durchgefallen
    expect(990 - withIt.lowest).toBeLessThan(10); // am kurzen Seil weitergeschwungen
    expect(withIt.rope.length).toBeGreaterThanOrEqual(TAKE_UP_MIN);
  });

  it('ueber dem Einhaengepunkt und bei gespanntem Seil: nichts', () => {
    const rope = { x: 0, y: 100, z: 0, length: 20 };
    expect(takeUp({ x: 5, y: 105, z: 0 }, rope)).toBe(rope);
    expect(takeUp({ x: 0, y: 80, z: 0 }, rope)).toBe(rope);
    expect(takeUp({ x: 0, y: 90, z: 0 }, rope).length).toBe(10);
    expect(takeUp({ x: 0, y: 98, z: 0 }, rope).length).toBe(TAKE_UP_MIN);
  });
});

// Florian (Task 44): mit langem Seil, viel Anschwung und Loslassen im besten Moment weit ueber das ESB hinaus.
// Die Hilfen (Einholen, Schwung-Zug, Sprung) tragen nie hoeher als der eigene Schwung oder HELP_CAP ueber den Anker.
describe('Hilfen mit Obergrenze', () => {
  const STILL = { forward: 0, right: 0, yaw: 0 };
  function apex(length, v0, reels) {
    const anchor = { x: 0, y: 400, z: 0 };
    let best = -Infinity;
    for (let releaseAt = 0.2; releaseAt < 12; releaseAt += 0.25) {
      let s = { x: 0, y: anchor.y - length, z: 0, vx: v0, vy: 0, vz: 0 };
      let rope = { ...anchor, length };
      for (let t = 0; t < releaseAt; t += DT) {
        if (reels && s.vy > 0 && rope.length > 0.6 * length) ({ state: s, rope } = reel(s, rope, 0.9 ** (DT / 0.2)));
        s = update(s, STILL, DT, [], { ...s }, rope, { swing: SWING_PUSH });
      }
      s = releaseBoost(s, RELEASE_BOOST, rope);
      let top = s.y;
      for (let k = 0; k < 20 / DT && s.vy > -1; k++) { s = update(s, STILL, DT, [], { ...s }, null, {}); top = Math.max(top, s.y); }
      best = Math.max(best, top);
    }
    return { best, own: anchor.y - length + (v0 * v0) / (2 * G), cap: anchor.y + HELP_CAP };
  }

  it('Gipfel hoechstens eigener Schwung oder 20 m ueber dem Anker, mit und ohne Einholen', { timeout: 120000 }, () => {
    for (const L of [30, 80, 150, 250]) for (const v0 of [20, 40]) for (const reels of [false, true]) {
      const { best, own, cap } = apex(L, v0, reels);
      expect(best, `Seil ${L} m, ${v0} m/s, Einholen ${reels}`).toBeLessThanOrEqual(Math.max(own, cap) + 0.5);
    }
  });

  it('ein normaler Schwung kommt weiter gut ueber den Anker', () => {
    const { best } = apex(30, 20, false);
    expect(best - 400).toBeGreaterThan(10);
  });
});

describe('Einholen je Druck (Task 53)', () => {
  it('kurze Seile 10 %, lange hoechstens 4 m', async () => {
    const { reelPress, REEL_MAX } = await import('../src/physics/rope.js');
    expect(20 * (1 - reelPress(20))).toBeCloseTo(2, 6); // 10 % von 20 m
    expect(100 * (1 - reelPress(100))).toBeCloseTo(REEL_MAX, 6); // statt 10 m
    expect(250 * (1 - reelPress(250))).toBeCloseTo(REEL_MAX, 6);
    expect(reelPress(0)).toBe(1);
  });
});
