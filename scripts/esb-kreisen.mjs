// Task 189: Vom ESB springen, nach 1-3 s Seil an die ESB-Wand, dann W, A, S oder D gehalten. Misst Fallen gegen Kreisen.
// Aufruf: node scripts/esb-kreisen.mjs [json-ausgabe]. Physik und Reihenfolge wie src/main.js; Blick zum Gebaeude.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
const { buildings, startPoint } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { update, standing, PHYSICS_DT: DT } = await load('/src/player/movement.js');
const { findAnchor, pivot, MAX_WEB_DISTANCE } = await load('/src/player/web.js');
const { takeUp, align, turn, SWING_PUSH } = await load('/src/physics/rope.js');
const { wrapStep } = await load('/src/physics/wrap.js');

const near = createGrid(buildings);
const START = startPoint();
const VARIANTS = {
  heute: { flow: true, carry: true },
  'kreuzung=a kurve=a': { flow: false, carry: false },
  'kreuzung=a kurve=a seil=b': { flow: false, carry: false, seil: 'b' },
  'seil=b': { flow: true, carry: true, seil: 'b' },
  'heute luft=b': { flow: true, carry: true, luft: 'b' },
  'kreuzung=a kurve=a seil=b luft=b': { flow: false, carry: false, seil: 'b', luft: 'b' },
};
const KEYS = { '-': { forward: 0, right: 0 }, W: { forward: 1, right: 0 }, A: { forward: 0, right: -1 }, S: { forward: -1, right: 0 }, D: { forward: 0, right: 1 } };
const EYE = 1.8;
const WINDOW = 8; // s nach dem Schuss, in denen gemessen wird (und die Taste gehalten gedacht ist)

function run(tune, key, shootAt, jumpDir) {
  // Abspringen: vom Dach in Richtung jumpDir (rad von Norden) laufen, der Rand loest den Absprung aus
  let s = { ...START, y: START.y };
  let rope = null;
  const track = [];
  let yaw = -jumpDir;
  let input = { forward: 1, right: 0, yaw };
  let jumped = null;
  for (let t = 0; t < 40; t += DT) {
    const air = !standing(near(s.x, s.z, 10), s);
    if (air && jumped === null) jumped = t;
    if (jumped !== null && !rope && !s.shot && t - jumped >= shootAt) {
      const look = Math.atan2(START.x - s.x, -(START.z - s.z)); // zum Gebaeudemittelpunkt
      const eye = { x: s.x, y: s.y + EYE, z: s.z };
      let hit = null;
      let dir = null;
      for (const u of [0.15, 0, -0.3, -0.6]) { // wie ein Spieler: erst waagerecht aufs Haus, sonst weiter nach unten zielen
        dir = { x: Math.sin(look) * Math.cos(u), y: Math.sin(u), z: -Math.cos(look) * Math.cos(u) };
        hit = findAnchor(eye, dir, near(s.x, s.z, 300), MAX_WEB_DISTANCE, [], false);
        if (hit) break;
      }
      let p = hit && pivot(hit);
      if (p && tune.flow) p = align(s, p, dir);
      rope = p && { ...p, length: Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) };
      s = { ...s, shot: true };
      yaw = -look;
      input = { ...KEYS[key], yaw };
      if (!rope) break;
    }
    if (rope) rope = takeUp(s, rope);
    if (tune.flow && air) ({ state: s, rope } = turn(s, rope, input.right, DT, tune.carry));
    const prev = s;
    s = update(s, input, DT, near(s.x, s.z, 10), START, rope, { swing: SWING_PUSH, seil: tune.seil, luft: tune.luft });
    if (s.restarted) break;
    if (s.cut) rope = null;
    if (tune.seil === 'b' && rope) ({ state: s, rope } = wrapStep(near, prev, s, rope));
    track.push({ t, x: s.x, y: s.y, z: s.z, vx: s.vx, vy: s.vy, vz: s.vz, rope: !!rope, after: jumped !== null && t - jumped >= shootAt });
    if (s.y <= 1 && jumped !== null) break;
  }
  return track;
}

// waagerechtes Tempo quer zur Linie zum Gebaeudemittelpunkt (Kreisen); Pendeln zum Haus hin und weg zaehlt nicht
const tangential = (p) => {
  const rx = p.x - START.x;
  const rz = p.z - START.z;
  return Math.abs(rx * p.vz - rz * p.vx) / (Math.hypot(rx, rz) || 1);
};

function measure(track) {
  const t0 = track.find((p) => p.after)?.t ?? 0;
  const after = track.filter((p) => p.after && p.rope && p.t - t0 <= WINDOW); // die ersten Sekunden nach dem Schuss: Fall und erster Bogen
  if (after.length < 2) return { rope: 0 };
  const sec = (n) => n * DT;
  let circling = 0; // laengste Zeit, in der die Hoehe innerhalb 5 m des Anfangs bleibt bei > 5 m/s seitlich
  for (let i = 0; i < after.length; i++) {
    let j = i;
    while (j < after.length && Math.abs(after[j].y - after[i].y) <= 5 && tangential(after[j]) > 5) j++;
    circling = Math.max(circling, sec(j - i));
  }
  let angle = 0; // Winkel um den Gebaeudemittelpunkt, Summe
  for (let i = 1; i < after.length; i++) {
    const a = Math.atan2(after[i - 1].z - START.z, after[i - 1].x - START.x);
    const b = Math.atan2(after[i].z - START.z, after[i].x - START.x);
    let d = b - a;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    angle += d;
  }
  const first = after[0];
  return {
    rope: +sec(after.length).toFixed(1),
    circling: +circling.toFixed(1),
    angle: Math.round((Math.abs(angle) * 180) / Math.PI),
    drop: Math.round(first.y - after.at(-1).y),
    minVy: +Math.min(...after.map((p) => p.vy)).toFixed(1),
    maxFlat: +Math.max(...after.map((p) => Math.hypot(p.vx, p.vz))).toFixed(1),
  };
}

if (process.env.SPUR) { // SPUR=variante|taste|schuss|sprung: Verlauf alle 0,5 s
  const [v, k, sh, d] = process.env.SPUR.split('|');
  const dirs = { N: 0, O: Math.PI / 2, S: Math.PI, W: -Math.PI / 2 };
  const tr = run(VARIANTS[v], k, Number(sh), dirs[d]);
  for (let i = 0; i < tr.length; i += Math.round(0.5 / DT)) {
    const p = tr[i];
    console.log(p.t.toFixed(1), p.after ? 'Seil' : 'frei', 'y', p.y.toFixed(0), 'vy', p.vy.toFixed(1), 'flach', Math.hypot(p.vx, p.vz).toFixed(1), 'quer', tangential(p).toFixed(1), 'Abstand', Math.hypot(p.x - START.x, p.z - START.z).toFixed(0));
  }
  await server.close();
  process.exit(0);
}
const rows = [];
for (const [name, tune] of Object.entries(VARIANTS)) {
  for (const key of Object.keys(KEYS)) {
    for (const shootAt of [1, 2, 3, 4]) {
      for (const [dn, dir] of [['N', 0], ['O', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]]) {
        rows.push({ variante: name, taste: key, schuss: shootAt, sprung: dn, ...measure(run(tune, key, shootAt, dir)) });
      }
    }
  }
}
for (const name of Object.keys(VARIANTS)) {
  for (const key of Object.keys(KEYS)) {
    const r = rows.filter((x) => x.variante === name && x.taste === key && x.rope);
    const bad = r.filter((x) => x.circling > 1.5);
    console.log(name.padEnd(28), key, `Fluege ${r.length}`, `Kreisen>1,5s: ${bad.length}`, `laengstes ${Math.max(0, ...r.map((x) => x.circling))} s`, `max Winkel ${Math.max(0, ...r.map((x) => x.angle))}°`);
  }
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
await server.close();
