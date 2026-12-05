import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { update, jump, JUMP_UP, supportHeight, blocked, cushion, WALK_SPEED, AIR_SHIFT, RADIUS, PUSH_OFF, PUSH_STAND, EDGE_JUMP_UP, EDGE_JUMP_SPEED } from '../src/player/movement.js';

const START = { x: 0, y: 381, z: 0, vx: 0, vy: 0, vz: 0 };
const STILL = { forward: 0, right: 0, yaw: 0 };
const DT = 1 / 60;
const run = (state, input, seconds) => {
  let s = state;
  const seen = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    s = update(s, input, DT, buildings, START);
    seen.push(s);
  }
  return { s, seen };
};

describe('Stehen und Laufen', () => {
  it('bleibt auf dem Dach stehen', () => {
    const { s } = run(START, { forward: 0, right: 0, yaw: 0 }, 2);
    expect(s).toEqual(START);
  });

  it('W laeuft in Blickrichtung (yaw 0 = -z) mit Laufgeschwindigkeit', () => {
    const { s } = run(START, { forward: 1, right: 0, yaw: 0 }, 1);
    expect(s.z).toBeCloseTo(-WALK_SPEED, 6);
    expect(s.x).toBeCloseTo(0, 6);
    expect(s.y).toBe(381);
  });

  it('D laeuft nach rechts (yaw 0 = +x)', () => {
    const { s } = run(START, { forward: 0, right: 1, yaw: 0 }, 1);
    expect(s.x).toBeCloseTo(WALK_SPEED, 6);
  });
});

describe('Absturz und Neustart', () => {
  it('ueber die Kante geschoben: faellt senkrecht auf die naechste Stufe', () => {
    // Dach esb-4 reicht bis x = 10, esb-3 (Dach 320 m) bis x = 30
    const { s } = run({ ...START, x: 10 + RADIUS + 0.1 }, STILL, 5);
    expect(s.y).toBe(320);
    expect(s.x).toBeCloseTo(10 + RADIUS + 0.1, 6);
  });

  it('ueber die Kante gelaufen: Absprung, Schwung bleibt in der Luft erhalten, Landung stoppt ihn', () => {
    const { s: off, seen: walk } = run({ ...START, x: 9 }, { forward: 0, right: 1, yaw: 0 }, 0.5);
    const jump = walk.find((p) => p.vy !== 0);
    expect(jump.vx).toBeCloseTo(EDGE_JUMP_SPEED, 6);
    expect(jump.vy).toBe(EDGE_JUMP_UP);
    expect(jump.y).toBe(381); // abgesprungen wird auf Dachhoehe
    expect(off.vx).toBeCloseTo(EDGE_JUMP_SPEED, 6); // D bleibt gedrueckt: verschiebt nur, aendert den Schwung nicht
    const { seen: flight } = run(off, STILL, 1);
    expect(flight.every((p) => p.vx === off.vx)).toBe(true);
    // Landung: aus der Luft ueber dem Dach von esb-3 (320 m)
    const { s, seen } = run({ x: 20, y: 330, z: 0, vx: 6, vy: 0, vz: 0 }, STILL, 3);
    expect(seen.some((p) => p.y < 330 && p.y > 320 && p.vx === 6)).toBe(true);
    expect(s.vx).toBe(0);
    expect(s.y).toBe(320);
  });

  it('auf der Strasse: Neustart oben auf dem Empire State Building, jedes Mal', () => {
    // von x = 60 auf Hoehe 381 ins Leere: unter (70, 0) steht kein Gebaeude
    for (let i = 0; i < 3; i++) {
      const { seen } = run({ ...START, x: 70 }, STILL, 12);
      expect(seen.some((s) => s.y === START.y && s.x === START.x && s.z === START.z)).toBe(true);
      expect(seen.every((s) => s.y > 0)).toBe(true);
    }
  });
});

describe('supportHeight', () => {
  it('liefert das hoechste Dach unter den Fuessen, sonst 0', () => {
    expect(supportHeight(buildings, 0, 0, 400)).toBe(381);
    expect(supportHeight(buildings, 0, 0, 350)).toBe(320);
    expect(supportHeight(buildings, 70, 0, 400)).toBe(0);
  });
});

describe('Kollision', () => {
  // Auf dem Dach von esb-3 (320 m) steht esb-4 als Wand: x und z jeweils -10..10, bis 381 m
  const ON_ESB3 = { x: 20, y: 320, z: 0, vx: 0, vy: 0, vz: 0 };

  it('Wand stoppt: man laeuft nicht in esb-4 hinein', () => {
    const { s } = run(ON_ESB3, { forward: 0, right: -1, yaw: 0 }, 3);
    expect(s.x).toBeGreaterThanOrEqual(10 + RADIUS - 0.2);
    expect(s.y).toBe(320);
  });

  it('schraeg gegen die Wand: gleitet entlang', () => {
    const { s } = run({ ...ON_ESB3, x: 12 }, { forward: 1, right: -1, yaw: 0 }, 1); // ohne Wand landete x bei etwa 7,8
    expect(s.x).toBeGreaterThanOrEqual(10 + RADIUS - 0.2);
    expect(s.z).toBeCloseTo(-WALK_SPEED / Math.SQRT2, 1);
  });

  it('Fallen dicht an einer Fassade bleibt unbehindert', () => {
    // m12 steht bei z -105..-55, 200 m hoch; die Figur faellt 0,5 m davor
    const { seen } = run({ ...START, x: 0, y: 300, z: -54.5 }, STILL, 10);
    const falling = seen.slice(0, seen.findIndex((p) => p.y === START.y));
    expect(falling.length).toBeGreaterThan(100);
    expect(falling.every((p) => p.z === -54.5 && p.x === 0)).toBe(true);
  });

  it('blocked: im Gebaeude ja, auf dem Dach nein', () => {
    expect(blocked(buildings, 0, 0, 350)).toBe(true);
    expect(blocked(buildings, 0, 0, 381)).toBe(false);
    expect(blocked(buildings, 70, 0, 100)).toBe(false);
  });
});

describe('Abstossen', () => {
  it('in der Luft gegen eine Wand: man stoesst sich ab, statt zu kleben', () => {
    // esb-4 reicht bis x = 10; die Figur fliegt in der Luft mit 8 m/s nach -x darauf zu
    const s = update({ x: 10 + RADIUS + 0.01, y: 350, z: 0, vx: -8, vy: 0, vz: 0 }, STILL, DT, buildings, START);
    expect(s.vx).toBe(PUSH_STAND); // frontal: sanft loesen (Task 80)
    expect(update({ x: 10 + RADIUS + 0.01, y: 350, z: 0, vx: -8, vy: 0, vz: 0 }, STILL, DT, buildings, START, null, { bounce: 'b' }).vx).toBe(PUSH_OFF);
    expect(s.x).toBeGreaterThanOrEqual(10 + RADIUS);
  });
});

describe('Polster vor Waenden', () => {
  // m12: x -40..40, z -105..-55, 200 m hoch. Die Figur fliegt auf 150 m Hoehe vor seiner Nordfassade (z = -55)
  const fly = (s, seconds) => run(s, STILL, seconds).seen;
  const hspeed = (p) => Math.hypot(p.vx, p.vz);

  it('schraeg (30 Grad, wie in der Haeuserreihe) auf die Wand zu: wird entlang gelenkt, beruehrt sie nicht, Tempo bleibt', () => {
    const seen = fly({ x: -20, y: 150, z: -45, vx: 20, vy: 0, vz: -11.5 }, 0.6);
    expect(seen.every((p) => !blocked(buildings, p.x, p.z, p.y))).toBe(true);
    expect(seen.every((p) => p.z > -55 + RADIUS)).toBe(true);
    const end = seen.at(-1);
    expect(hspeed(end)).toBeCloseTo(Math.hypot(20, 11.5), 6);
    expect(end.vx).toBeGreaterThan(22); // Schwung geht jetzt die Strasse entlang
  });

  it('fast frontal auf die Wand zu: bremst, statt den kleinen Rest zur Seite auf volles Tempo aufzublasen', () => {
    const seen = fly({ x: 0, y: 150, z: -45, vx: 1, vy: 0, vz: -20 }, 0.6);
    expect(seen.every((p) => p.z > -55 + RADIUS)).toBe(true);
    expect(Math.abs(seen.at(-1).vx)).toBeLessThan(3);
  });

  it('Seil laeuft durch das Haus: das Polster bremst nur, statt umzulenken', () => {
    const s = { x: 0, y: 150, z: -52, vx: 20, vy: 0, vz: -11.5 }; // 3 m vor der Suedwand von m12 (z = -55), 30 Grad
    const behind = { x: 0, y: 180, z: -120, length: 70 }; // Anker hinter m12
    const over = { x: 0, y: 180, z: -40, length: 30 }; // Anker ueber der Strasse
    expect(Math.hypot(cushion(buildings, s, DT, behind).vx, cushion(buildings, s, DT, behind).vz)).toBeLessThan(Math.hypot(20, 11.5) - 0.2);
    expect(cushion(buildings, s, DT, behind).vx).toBe(20);
    expect(Math.hypot(cushion(buildings, s, DT, over).vx, cushion(buildings, s, DT, over).vz)).toBeCloseTo(Math.hypot(20, 11.5), 6);
  });

  it('frontal auf die Wand zu: bremst vor ihr ab', () => {
    const seen = fly({ x: 0, y: 150, z: -45, vx: 0, vy: 0, vz: -20 }, 0.6);
    expect(seen.every((p) => p.z > -55 + RADIUS)).toBe(true);
  });

  it('an einer Ecke vorbei: gleitet herum statt hineinzuknallen', () => {
    // Ostkante von m12 bei x = 40; leicht nach innen gerichtet fliegt die Figur an ihr entlang
    const seen = fly({ x: 45, y: 150, z: -45, vx: -4, vy: 0, vz: -20 }, 3.2);
    expect(seen.every((p) => !blocked(buildings, p.x, p.z, p.y))).toBe(true);
    expect(seen.at(-1).z).toBeLessThan(-105); // ist an der ganzen Fassade vorbeigekommen
  });

  it('?wand=b: bei 5 bis 85 Grad entlang der Wand nie mehr Tempo als vorher, nur das natuerliche Rutschen', () => {
    const flat = [{ id: 'w', x: 0, z: -50, width: 2000, depth: 100, height: 400 }]; // Wand bei z = 0
    for (const v of [15, 25, 35]) for (let deg = 5; deg <= 85; deg += 10) {
      const a = (deg * Math.PI) / 180;
      let s = { x: 0, y: 300, z: 8, vx: Math.cos(a) * v, vy: 0, vz: -Math.sin(a) * v };
      for (let t = 0; t < 8 / (Math.sin(a) * v) + 1; t += DT) {
        s = update(s, STILL, DT, flat, START, null, { wand: 'b' });
        expect(s.vx, `${deg} Grad, ${v} m/s`).toBeLessThanOrEqual(Math.cos(a) * v + 1e-9);
      }
      expect(s.vx, `${deg} Grad, ${v} m/s`).toBeCloseTo(Math.cos(a) * v, 6);
    }
  });

  it('weit weg von Waenden: keine Wirkung', () => {
    const s = { x: 0, y: 150, z: -40, vx: 3, vy: 0, vz: -4 };
    expect(cushion(buildings, s, DT)).toEqual(s);
  });
});

describe('Absprung nur ins Freie', () => {
  it('gegen die Wand eines hoeheren Nachbarn hinter einer schmalen Luecke: kein Sprung nach oben', () => {
    // Niedriges Haus bis x = 0 (100 m), 0,5 m Luecke, dann ein hohes Haus (200 m); die Figur laeuft nach +x zur Kante
    const pair = [
      { id: 'low', x: -10, z: 0, width: 20, depth: 20, height: 100 },
      { id: 'tall', x: 10.5, z: 0, width: 20, depth: 20, height: 200 },
    ];
    let s = { x: -1, y: 100, z: 0, vx: 0, vy: 0, vz: 0 };
    for (let i = 0; i < 60; i++) {
      s = update(s, { forward: 0, right: 1, yaw: 0 }, DT, pair, START);
      expect(s.vy).toBeLessThanOrEqual(0); // nie nach oben
    }
  });
});

describe('Steuern in der Luft', () => {
  it('D in der Luft verschiebt nach rechts (yaw 0 = +x), ohne Schwung zu erzeugen; ohne Taste nichts', () => {
    const air = { x: 0, y: 150, z: -40, vx: 0, vy: 0, vz: 0 }; // frei zwischen esb und m12
    const moved = run(air, { forward: 0, right: 1, yaw: 0 }, 0.5).s;
    expect(moved.x).toBeCloseTo(AIR_SHIFT * 0.5, 6);
    expect(moved.vx).toBe(0); // keine Geschwindigkeit: loslassen beendet die Verschiebung sofort
    expect(run(moved, STILL, 0.5).s.x).toBeCloseTo(moved.x, 9);
    expect(run(air, STILL, 0.5).s.x).toBe(0);
  });
});

describe('Springen', () => {
  it('auf dem Dach: Leertaste springt, Lauftempo bleibt; in der Luft passiert nichts', () => {
    const roof = { ...START };
    const up = jump(roof, buildings);
    expect(up.vy).toBe(JUMP_UP);
    const walking = run(roof, { forward: 1, right: 0, yaw: 0 }, 0.1).s;
    const s = update(jump(walking, buildings), { forward: 1, right: 0, yaw: 0 }, DT, buildings, START);
    expect(s.y).toBeGreaterThan(381);
    expect(s.vz).toBeCloseTo(-WALK_SPEED, 6);
    const air = { x: 0, y: 150, z: -40, vx: 0, vy: -3, vz: 0 };
    expect(jump(air, buildings)).toBe(air);
  });

  it('der Sprung ist etwa 2,5 m hoch', () => {
    const seen = run(jump({ ...START }, buildings), STILL, 2).seen;
    expect(Math.max(...seen.map((p) => p.y)) - 381).toBeCloseTo((JUMP_UP * JUMP_UP) / (2 * 9.81), 1);
  });
});
