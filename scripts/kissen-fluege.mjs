// Flugtest fuer das unsichtbare Kissen: Standard, ?kissen=b und ?kissen=c auf echten Bloecken, ohne Schwerkraft und Seil.
// Drei Faelle: Strassenflug (fast parallel zur Fassade), frontal auf eine Ecke (Treffer 0,5-3 m neben der Hausecke) und
// frontal auf die Wandmitte. Ergebnis als Markdown-Tabelle auf der Konsole (fuer docs/ansicht/kissen-c-fluege.md).
// Aufruf: node scripts/kissen-fluege.mjs
import { readFileSync } from 'node:fs';
import { update, blocked, PHYSICS_DT as DT, HEAD, top, KISSEN_GAP } from '../src/player/movement.js';
import { createGrid } from '../src/world/grid.js';

const all = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
const near = createGrid(all);
const AREAS = [
  { name: 'Block 1 (-190, 1690), 15 m', x: -190, z: 1690, w: 320, d: 220, y: 15 },
  { name: 'Midtown (300, -300), 30 m', x: 300, z: -300, w: 320, d: 220, y: 30 },
];
const MODES = [['Standard', undefined], ['?kissen=b', 'b'], ['?kissen=c', 'c']];
const V = 20; // m/s
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function fly(start, mode, dist) {
  let s = start;
  let min = 1;
  for (let i = 0; i < dist / V / DT; i++) {
    s = update(s, { forward: 0, right: 0, yaw: 0 }, DT, near(s.x, s.z, 15), start, null, { gravity: 0, kissen: mode });
    const v = Math.hypot(s.vx, s.vz) / V;
    min = Math.min(min, v);
    if (v < 0.025) return { stop: true, min: 0 };
  }
  return { stop: false, min };
}
const at = (a, x, z, dx, dz) => ({ x, y: a.y, z, vx: dx * V, vy: 0, vz: dz * V });

// Freie Hausecken mit Seiten von mindestens 12 m (fuer die Wandmitte) auf Flughoehe. Frei heisst: kein anderer Quader
// bis KISSEN_GAP um die Ecke, sonst spannt ?kissen=c das Polster zum Nachbarn und dort ist keine Ecke.
function corners(a) {
  const level = all.filter((b) => Math.abs(b.x - a.x) < a.w / 2 && Math.abs(b.z - a.z) < a.d / 2 && a.y < top(b) && a.y + HEAD > (b.base ?? 0));
  const inside = (x, z) => level.some((o) => Math.abs(x - o.x) < o.width / 2 && Math.abs(z - o.z) < o.depth / 2);
  const out = [];
  for (const b of level) {
    if (b.width < 12 || b.depth < 12) continue;
    for (const [kx, kz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x0 = b.x + (kx * b.width) / 2;
      const z0 = b.z + (kz * b.depth) / 2;
      if (inside(x0 + kx * 0.2, z0 + kz * 0.2) || inside(x0 + kx * 0.2, z0 - kz * 0.2) || inside(x0 - kx * 0.2, z0 + kz * 0.2)) continue;
      const g = KISSEN_GAP;
      if (level.some((o) => o !== b && !(Math.abs(o.x - b.x) < (o.width + b.width) / 2 && Math.abs(o.z - b.z) < (o.depth + b.depth) / 2)
        && Math.max(0, Math.abs(o.x - x0) - o.width / 2) <= g && Math.max(0, Math.abs(o.z - z0) - o.depth / 2) <= g
        && Math.hypot(Math.max(0, Math.abs(o.x - x0) - o.width / 2), Math.max(0, Math.abs(o.z - z0) - o.depth / 2)) <= g)) continue;
      out.push({ b, x0, z0, kx, kz });
    }
  }
  return out;
}

const rows = [];
for (const a of AREAS) {
  // 1. Strassenflug: Start frei und mindestens 8 m von jedem Haus, Richtung Achse +-15 Grad
  const street = [];
  while (street.length < 150) {
    const x = a.x + (rnd() - 0.5) * a.w * 0.8;
    const z = a.z + (rnd() - 0.5) * a.d * 0.8;
    const clear = [-8, 0, 8].every((ox) => [-8, 0, 8].every((oz) => !blocked(near(x + ox, z + oz, 10), x + ox, z + oz, a.y)));
    if (!clear) continue;
    const ang = Math.floor(rnd() * 4) * (Math.PI / 2) + ((rnd() * 2 - 1) * 15 * Math.PI) / 180;
    street.push(at(a, x, z, Math.cos(ang), Math.sin(ang)));
  }
  // 2./3. Frontal: von 25 m vor der Wand senkrecht darauf zu; Ecke = Treffer 0,5-3 m neben der Ecke, Mitte = Wandmitte
  const corner = [];
  const middle = [];
  for (const c of corners(a)) {
    for (const along of ['x', 'z']) { // Wand, auf die man trifft: senkrecht zu x (Seite) oder zu z (Front)
      const [nx, nz] = along === 'x' ? [c.kx, 0] : [0, c.kz]; // Wandnormale nach aussen
      for (const off of [0.5, 1.5, 3]) {
        const px = along === 'x' ? c.x0 + nx * 25 : c.x0 - c.kx * off;
        const pz = along === 'x' ? c.z0 - c.kz * off : c.z0 + nz * 25;
        corner.push(at(a, px, pz, -nx, -nz));
      }
      const mx = along === 'x' ? c.x0 + nx * 25 : c.b.x;
      const mz = along === 'x' ? c.b.z : c.z0 + nz * 25;
      middle.push(at(a, mx, mz, -nx, -nz));
    }
  }
  const free = (list) => list.filter((s) => !blocked(near(s.x, s.z, 10), s.x, s.z, a.y));
  for (const [label, list, dist] of [['Strassenflug', free(street), 100], ['frontal auf Ecke', free(corner), 40], ['frontal auf Wandmitte', free(middle), 40]]) {
    const cells = MODES.map(([, m]) => {
      const r = list.map((s) => fly(s, m, dist));
      const stops = r.filter((q) => q.stop).length;
      const slow = r.filter((q) => !q.stop && q.min < 0.8).length;
      return `${stops} stehen, ${slow} unter 80 %`;
    });
    rows.push(`| ${a.name} | ${label} | ${list.length} | ${cells.join(' | ')} |`);
  }
}
console.log(`| Ausschnitt | Fall | Flüge | ${MODES.map(([n]) => n).join(' | ')} |`);
console.log(`| --- | --- | --- | ${MODES.map(() => '---').join(' | ')} |`);
console.log(rows.join('\n'));
