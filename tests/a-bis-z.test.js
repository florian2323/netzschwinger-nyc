// Durchlauf A bis Z mit fester Eingabe: vom Dach des Empire State Building ueber die Kante laufen und abspringen,
// im Fallen einen Faden an die Fassade schiessen, schwingen, loslassen, auf einem anderen Dach landen.
// Route per Suche gefunden (viele Routen moeglich), hier eine davon fest.
import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { update, PHYSICS_DT as DT, top, RADIUS } from '../src/player/movement.js';
import { findAnchor, pivot } from '../src/player/web.js';

const START = { x: 0, y: 381, z: 0, vx: 0, vy: 0, vz: 0 };
const EYE_HEIGHT = 1.8;
const WALK_LEFT = { forward: 0, right: -1, yaw: 0 }; // nach -x
const STILL = { forward: 0, right: 0, yaw: 0 };
const AIM = { yawDeg: 30, pitchDeg: -30 }; // zurueck und hinunter zur Fassade des Turms
const SHOOT_AFTER = 1; // s im freien Fall
const RELEASE_AFTER = 0.8; // s am Faden

const roofUnder = (s) => buildings.find((b) => Math.abs(s.x - b.x) <= b.width / 2 + RADIUS
  && Math.abs(s.z - b.z) <= b.depth / 2 + RADIUS && Math.abs(top(b) - s.y) < 0.02);

function play(useRope = true) {
  const log = [];
  let s = START;
  const tick = (input, rope = null) => { s = update(s, input, DT, buildings, START, rope); log.push(s); if (s.restarted) throw new Error('Neustart: auf der Strasse gelandet'); };

  while (s.vy === 0) tick(WALK_LEFT); // zur Kante laufen, bis man faellt
  for (let i = 0; i < Math.round(SHOOT_AFTER / DT); i++) tick(STILL);

  const yaw = (AIM.yawDeg * Math.PI) / 180;
  const pitch = (AIM.pitchDeg * Math.PI) / 180;
  const dir = { x: Math.cos(pitch) * Math.cos(yaw), y: Math.sin(pitch), z: Math.cos(pitch) * Math.sin(yaw) };
  const hit = findAnchor({ x: s.x, y: s.y + EYE_HEIGHT, z: s.z }, dir, buildings);
  const p = hit && pivot(hit); // wie im Spiel: Drehpunkt vor der Wand
  const rope = useRope && hit && { ...p, length: Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) };
  for (let i = 0; i < Math.round(RELEASE_AFTER / DT); i++) tick(STILL, rope);

  while (s.vy !== 0) tick(STILL); // fliegen bis zur Landung
  return { s, hit, log };
}

describe('Durchlauf A bis Z', () => {
  it('landet nach Schwung auf dem Dach eines anderen Gebaeudes', () => {
    const { s, hit } = play();
    expect(hit).not.toBeNull();
    const roof = roofUnder(s);
    expect(roof).toBeDefined();
    expect(roof.id.startsWith('esb')).toBe(false);
    expect(s.y).toBe(top(roof));
  });

  it('ohne Faden klappt es nicht: der Absprung traegt ueber die Stufen des Turms hinaus auf die Strasse', () => {
    expect(() => play(false)).toThrow('Neustart');
  });

  it('ist reproduzierbar', () => {
    expect(play().s).toEqual(play().s);
  });
});
