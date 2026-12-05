// Testflug-Paket fuer das Schwingen (Task 85): feste Lagen mit der echten Physik, gezaehlt werden drei Symptome je Flug.
// Festhaengen: waagerechtes Tempo faellt in 0,5 s um mehr als die Haelfte. Herumreissen: Flugrichtung dreht in 0,5 s um
// mehr als 10 Grad, ohne neues Seil (keine Seitwaertstaste in allen Lagen). Schweben: am Seil laenger als 1 s unter 2 m/s,
// nicht auf einem Dach. Die Werte in LIMIT sind der Stand vor Task 86: sie duerfen nur sinken.
// Tabelle fuer docs/ansicht/85-testflug.md: TABELLE=1 npx vitest run --pool=vmThreads --disableConsoleIntercept tests/swing-probe.test.js
import { it, expect } from 'vitest';
import { update, standing, PHYSICS_DT as DT } from '../src/player/movement.js';
import { takeUp, SWING_PUSH } from '../src/physics/rope.js';
import { wrapStep } from '../src/physics/wrap.js';
import { buildings, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { fly, AVENUE_X } from './fixtures/cross-flight.js';

const WINDOW = Math.round(0.5 / DT); // Schritte
const LOSS = 0.5;
const MIN_SPEED = 5; // m/s: nur wer vorher mindestens so schnell war, kann „haengen bleiben“
const TURN = 10; // Grad
const DIR_SPEED = 1; // m/s: langsamer gibt es keine Richtung
const FLOAT_SPEED = 2; // m/s
const FLOAT_TIME = 1; // s
const SPEEDS = [15, 25, 35];
const STILL = { forward: 0, right: 0, yaw: 0 };

// track: je Schritt { vx, vy, vz, r (Seil oder null), stand }
function symptoms(track) {
  const flat = (p) => Math.hypot(p.vx, p.vz);
  const anchor = (p) => (p.r ? `${p.r.x},${p.r.y},${p.r.z}` : '');
  let loss = 0; // groesster Anteil
  let turn = 0; // groesste Drehung, Grad
  let float = 0; // laengstes Schweben, s
  let run = 0;
  let newRope = -Infinity; // Schritt, in dem zuletzt ein neues Seil kam
  for (let i = 0; i < track.length; i++) {
    const p = track[i];
    if (i > 0 && p.r && anchor(p) !== anchor(track[i - 1])) newRope = i;
    run = p.r && !p.stand && Math.hypot(p.vx, p.vy, p.vz) < FLOAT_SPEED ? run + DT : 0;
    float = Math.max(float, run);
    if (i < WINDOW) continue;
    const q = track[i - WINDOW];
    if (flat(q) >= MIN_SPEED) loss = Math.max(loss, 1 - flat(p) / flat(q));
    if (newRope > i - WINDOW || flat(p) < DIR_SPEED || flat(q) < DIR_SPEED) continue;
    turn = Math.max(turn, (Math.abs(Math.atan2(q.vx * p.vz - q.vz * p.vx, q.vx * p.vx + q.vz * p.vz)) * 180) / Math.PI);
  }
  return { loss, turn, float };
}

let wand; // Schalter ?wand=, je Test gesetzt
let ecke; // Schalter ?ecke=, ebenso
let schweben; // Schalter ?schweben=, ebenso
let bounce; // Schalter ?abprall=, ebenso
let seil; // Schalter ?seil=, ebenso

// Freier Flug in den Haeusern `near`, ohne Tasten
function glide(near, start, seconds, rope = null) {
  let s = start;
  let r = rope;
  const track = [{ ...s, r, stand: false }];
  for (let t = 0; t < seconds; t += DT) {
    if (r) r = takeUp(s, r); // wie src/main.js
    const prev = s;
    s = update(s, STILL, DT, near(s.x, s.z, 40), start, r, { swing: SWING_PUSH, wand, ecke, schweben, bounce });
    if (s.restarted) break;
    if (s.cut) r = null; // wie src/main.js
    if (seil === 'b' && r) ({ state: s, rope: r } = wrapStep(near, prev, s, r));
    track.push({ ...s, r, stand: standing(near(s.x, s.z, 40), s) });
  }
  return track;
}

// Avenue entlang nach Norden (-z) an der Suedostecke eines Blocks vorbei. offset: so weit liegt die Mitte der Figur
// westlich der Hausflucht (x = 0), also in die Ecke hinein
function corners() {
  const near = createGrid([{ id: 'c', x: -50, z: -50, width: 100, depth: 100, height: 400 }]);
  return SPEEDS.flatMap((v) => Array.from({ length: 13 }, (_, i) => {
    const offset = i * 0.25;
    return { v, offset, ...symptoms(glide(near, { x: -offset, y: 300, z: 25, vx: 0, vy: 0, vz: -v }, 50 / v)) };
  }));
}

// Flache Wand bei z = 0, Anflug im Winkel deg zur Wand (90 waere frontal). keep: Tempo am Ende im Verhaeltnis zum Anfang
function walls() {
  const near = createGrid([{ id: 'w', x: 0, z: -50, width: 2000, depth: 100, height: 400 }]);
  return SPEEDS.flatMap((v) => Array.from({ length: 9 }, (_, i) => {
    const deg = 5 + i * 10;
    const a = (deg * Math.PI) / 180;
    const start = { x: 0, y: 300, z: 8, vx: Math.cos(a) * v, vy: 0, vz: -Math.sin(a) * v };
    const track = glide(near, start, 8 / -start.vz + 1);
    return { v, deg, keep: Math.hypot(track.at(-1).vx, track.at(-1).vz) / v, ...symptoms(track) };
  }));
}

// 5th Avenue geradeaus ueber 5 Querstrassen, Seil automatisch am Mast, nur W (wie tests/crossing.test.js)
function crossings() {
  const near = createGrid(buildings);
  const world = { near, poles: [...polePositions(buildings, near), ...towerPoles] };
  return [500, 300, 100, -100, -300].flatMap((z) => [60, 80].map((y) => {
    const track = fly(world, { wand, ecke, schweben, bounce, seil, start: { x: AVENUE_X, y, z }, plan: () => ({ look: 0, side: 0 }), done: (s) => s.z < z - 420 });
    return { z, y, ...symptoms(track.map((p) => ({ ...p, stand: standing(near(p.x, p.z, 10), p) }))) };
  }));
}

// Seil quer durch ein Haus von 20 x 20 x 100 m
function through() {
  const near = createGrid([{ id: 'h', x: 0, z: 0, width: 20, depth: 20, height: 100 }]);
  const start = { x: 14, y: 60, z: 0, vx: 0, vy: 0, vz: 0 };
  const anchor = { x: -11, y: 90, z: 0 };
  const rope = { ...anchor, length: Math.hypot(anchor.x - start.x, anchor.y - start.y) };
  return [symptoms(glide(near, start, 6, rope))];
}

// Je Lage: Zahl der Fluege und der Fluege mit Symptom (stuck, jerk, hover); Stand heute
const LIMIT = {
  Blockecke: { flights: 39, stuck: 39, jerk: 0, hover: 0 },
  Wandtreffer: { flights: 27, stuck: 6, jerk: 21, hover: 0 },
  Kreuzung: { flights: 10, stuck: 0, jerk: 0, hover: 0 },
  'Seil durchs Haus': { flights: 1, stuck: 0, jerk: 0, hover: 1 },
};
// ?wand=b (Task 86, kein Extraschub): mehr „Festhaengen“, weil das natuerliche Rutschen ab 65 Grad ueber die Haelfte nimmt;
// den Unterschied zum Standard zeigt „Tempo danach“ (tests/movement.test.js, docs/ansicht/85-testflug.md)
const LIMIT_B = { ...LIMIT, Wandtreffer: { flights: 27, stuck: 9, jerk: 21, hover: 0 } };
// ?ecke=b (Task 87): Versatz 0 bis 1,5 m wird an der Ecke vorbeigeschoben
const LIMIT_E = { ...LIMIT, Blockecke: { flights: 39, stuck: 18, jerk: 0, hover: 0 } };
// ?schweben=b (Task 88): das Seil durchs Haus loest sich, kein Schweben mehr
const LIMIT_S = { ...LIMIT, 'Seil durchs Haus': { flights: 1, stuck: 0, jerk: 0, hover: 0 } };
const SCENES = { Blockecke: corners, Wandtreffer: walls, Kreuzung: crossings, 'Seil durchs Haus': through };

const count = (rows) => ({
  flights: rows.length,
  stuck: rows.filter((r) => r.loss > LOSS).length,
  jerk: rows.filter((r) => r.turn > TURN).length,
  hover: rows.filter((r) => r.float > FLOAT_TIME).length,
});
const max = (rows, key) => Math.max(...rows.map((r) => r[key]));

const SWITCHES = [['Standard', {}, LIMIT], ['wand=b', { wand: 'b' }, LIMIT_B], ['ecke=b', { ecke: 'b' }, LIMIT_E],
  ['schweben=b', { schweben: 'b' }, LIMIT_S],
  ['seil=b', { seil: 'b' }, LIMIT], // Task 92
  ['alle b mit seil', { wand: 'b', ecke: 'b', schweben: 'b', seil: 'b' }, { ...LIMIT_B, Blockecke: LIMIT_E.Blockecke, 'Seil durchs Haus': LIMIT_S['Seil durchs Haus'] }],
  // ?abprall=d (Task 90): allein und mit allen neuen Schaltern zusammen, gleiche Grenzen wie ohne
  ['abprall=d', { bounce: 'd' }, LIMIT],
  ['alle b', { wand: 'b', ecke: 'b', schweben: 'b' }, { ...LIMIT_B, Blockecke: LIMIT_E.Blockecke, 'Seil durchs Haus': LIMIT_S['Seil durchs Haus'] }],
  ['alle b, abprall=d', { wand: 'b', ecke: 'b', schweben: 'b', bounce: 'd' }, { ...LIMIT_B, Blockecke: LIMIT_E.Blockecke, 'Seil durchs Haus': LIMIT_S['Seil durchs Haus'] }]];
const CASES = SWITCHES.flatMap(([label, set, limits]) => Object.keys(SCENES).map((name) => [name, label, set, limits]));

it.each(CASES)('%s (%s): nicht schlechter als gemessen', { timeout: 120000 }, (name, label, set, limits) => {
  ({ wand, ecke, schweben, bounce, seil } = set);
  const limit = limits[name];
  const rows = SCENES[name]();
  const found = count(rows);
  if (process.env.TABELLE) {
    console.log(`| ${label} | ${name} | ${found.flights} | ${found.stuck} (${(max(rows, 'loss') * 100).toFixed(0)} %) | ${found.jerk} (${max(rows, 'turn').toFixed(0)}°) | ${found.hover} (${max(rows, 'float').toFixed(1)} s) |`);
    for (const r of rows) console.log(label, name, JSON.stringify(r, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));
  }
  expect(found.flights).toBe(limit.flights);
  for (const key of ['stuck', 'jerk', 'hover']) expect(found[key], key).toBeLessThanOrEqual(limit[key]);
});

// Gegenprobe: die Zaehler schlagen an, wenn es das Symptom gibt, und schweigen beim ungestoerten Flug
it('Zaehler erkennen die drei Symptome', () => {
  const step = (vx, vz, r = null) => ({ vx, vy: 0, vz, r, stand: false });
  const line = (a, b) => [...Array(WINDOW).fill(a), ...Array(WINDOW).fill(b)];
  expect(symptoms(line(step(0, -20), step(0, -20)))).toEqual({ loss: 0, turn: 0, float: 0 });
  expect(symptoms(line(step(0, -20), step(0, -8))).loss).toBeCloseTo(0.6);
  expect(symptoms(line(step(0, -20), step(20, -20))).turn).toBeCloseTo(45);
  expect(symptoms(line(step(0, -20), step(20, -20, { x: 1, y: 2, z: 3 }))).turn).toBe(0); // neues Seil
  expect(symptoms(Array(Math.round(2 / DT)).fill(step(0, -1, { x: 1, y: 2, z: 3 }))).float).toBeCloseTo(2);
});
