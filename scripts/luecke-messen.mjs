// Task 188: Streifende Anfluege entlang echter Fassaden; zaehlt, wie oft man in eine schmale Luecke zwischen zwei
// Haeusern gelenkt wird. Aufruf: node scripts/luecke-messen.mjs [kissen|-] [stichprobe] [json-ausgabe]
import { readFileSync, writeFileSync } from 'node:fs';
import { update, blocked, cornerPass, stepPass, PHYSICS_DT as DT } from '../src/player/movement.js';
import { createGrid } from '../src/world/grid.js';

const all = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
const near = createGrid(all);
const kissen = process.argv[2] === '-' ? undefined : (process.argv[2] ?? 'b');
const N = Number(process.argv[3] ?? 3000);
const Y = 25;
const free = (x, z) => !blocked(near(x, z, 10), x, z, Y);
// freie Breite quer zur Flugachse u durch (x, z), hoechstens 12 m
function span(x, z, u) {
  let a = 0;
  let c = 0;
  const at = (k) => (u === 'x' ? [x, z + k] : [x + k, z]);
  while (a < 6 && free(...at(a + 0.5))) a += 0.5;
  while (c < 6 && free(...at(-c - 0.5))) c += 0.5;
  return a + c;
}
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const flights = [];
for (let n = 0; n < N; n++) {
  const b = all[Math.floor(rnd() * all.length)];
  if (b.height < 30) continue;
  const u = b.width >= b.depth ? 'x' : 'z';
  const w = u === 'x' ? 'z' : 'x';
  const halfW = (w === 'z' ? b.depth : b.width) / 2;
  const side = rnd() < 0.5 ? 1 : -1;
  const dir = rnd() < 0.5 ? 1 : -1;
  const off = [0.6, 1.5, 3][Math.floor(rnd() * 3)];
  const deg = [0, 5, 10, 18][Math.floor(rnd() * 4)];
  const a = (deg * Math.PI) / 180;
  const v = 20;
  const alongStart = b[u] - dir * ((u === 'x' ? b.width : b.depth) / 2 + 20);
  const across = b[w] + side * (halfW + off);
  const start = u === 'x'
    ? { x: alongStart, y: Y, z: across, vx: dir * v * Math.cos(a), vy: 0, vz: -side * v * Math.sin(a) }
    : { x: across, y: Y, z: alongStart, vx: -side * v * Math.sin(a), vy: 0, vz: dir * v * Math.cos(a) };
  if (!free(start.x, start.z)) continue;
  let s = start;
  let slow = 1;
  let gap = 0;
  let minSpan = 99;
  let turn = 0;
  const h0 = Math.atan2(start.vx, start.vz);
  let cs = 0;
  let ss = 0;
  for (let t = 0; t < 3; t += DT) {
    if (Math.hypot(s.vx, s.vz) > 5) {
      const c = cornerPass(near(s.x, s.z, 10), s, DT);
      const q = stepPass(near(s.x, s.z, 10), s, DT);
      if (Math.abs(c.x - s.x) + Math.abs(c.z - s.z) > 1e-6) cs = 1;
      if (Math.abs(q.x - s.x) + Math.abs(q.z - s.z) > 1e-6) ss = 1;
    }
    s = update(s, { forward: 0, right: 0, yaw: 0 }, DT, near(s.x, s.z, 10), start, null, { gravity: 0, kissen });
    const sp = Math.hypot(s.vx, s.vz);
    slow = Math.min(slow, sp / v);
    if (sp > 5) {
      let d = Math.abs(((Math.atan2(s.vx, s.vz) - h0) * 180) / Math.PI);
      if (d > 180) d = 360 - d;
      if (d > turn) turn = d;
      if (d > 25 && gap === 0 && span(s.x, s.z, u) < 6) { gap = 1; minSpan = span(s.x, s.z, u); }
    }
  }
  flights.push({ id: b.id, u, dir, side, off, deg, slow, turn, gap, cs, ss, endSpan: minSpan, at: [Math.round(start.x), Math.round(start.z)] });
}
const bad = flights.filter((f) => f.gap === 1);
const viaShift = bad.filter((f) => f.cs || f.ss);
const stuck = flights.filter((f) => f.slow < 0.05);
const min90 = flights.filter((f) => f.slow < 0.9).length;
console.log(JSON.stringify({ kissen, fluege: flights.length, inLuecke: bad.length, davonEckeOderStufe: viaShift.length, davonEcke: bad.filter((f) => f.cs).length, davonStufe: bad.filter((f) => f.ss).length, stehen: stuck.length, unter90: min90, abgelenkt25: flights.filter((f) => f.turn > 25).length }));
if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(bad, null, 1));
