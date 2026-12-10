// Dinge zum Festhalten (Task 157, seit Task 187 Standard, ?halt=a schaltet sie ab): Wo auf "Midtown kurz" und "Downtown lang" hohe Masten fehlen, stehen Wassertuerme
// auf Daechern, Baukraene und einzelne Heissluftballons (schwebend an fester Stelle). Alle sind Quader: Physik = Zeichnung.
import * as THREE from 'three';
import { top } from '../player/movement.js';

// Wege der beiden Strecken (Start am ESB, dann die Ziele aus goals.js)
export const HOLD_PATHS = {
  kurz: [[0, 0], [-314, -733], [-136, -1286]],
  downtown: [[0, 0], [102, 868], [-117, 4569]],
  // Task 187: von Downtown bis zur Suedspitze (Gebaeude dort hoechstens 27 m, Masten ab z 5500 duenn bis keine; gemessen)
  sued: [[-117, 4569], [200, 5500], [400, 5780]],
  bruecken: [[0, 0], [540, -731], [2590, 2874], [1663, 4057], [1330, 4536]], // Task 191: Ringe der Strecke „Brücken“
  // Task 195: Central Park (PARK in park.js, x -783..40, z -6240..-2065): der Laenge nach 59th bis 110th Street, quer auf Hoehe des Reservoirs
  park: [[-371, -2065], [-371, -6240]],
  parkquer: [[-640, -4538], [40, -4538]], // Kontrolle bis fe3f319: Weg beginnt bei -640 statt am Westrand -783, sonst griff der feste Nordflug (island-route) einen Ballon; die Strecke bis -783 decken Haeuser und Ballons trotzdem ab (nachgemessen)
  // Task 203 (#24): Chrysler-Ring bis Williamsburg Bridge, niedrige Haeuser. Muss zuletzt stehen, sonst verschieben sich die Halte oben
  brueckenhoch: [[540, -731], [2590, 2874]],
};
export const HOLD_HIGH = { brueckenhoch: { minY: 60, tiers: [90, 130] } }; // nur hohe Kraene, wo keiner passt Ballons
export const HOLD_BALLOON_ONLY = ['park', 'parkquer']; // im Park stehen keine Haeuser: nur Ballons
export const HOLD_REACH = 75; // m waagerecht um den Weg: damit liegt hoechstens alle 150 m ein Halt
export const HOLD_REACH_SUED = 50; // m: im Suedzipfel dichter, hoechstens alle 100 m ein Halt
export const holdReach = (id) => (id === 'sued' ? HOLD_REACH_SUED : HOLD_REACH);
export const HOLD_TIERS = [60, 90, 130]; // m, Hoehenstufen fuer Kraene und Ballons (Task 187)
export const HOLD_MIN_Y = 40; // m, tiefere Anker reichen nicht zum Schwingen
const STEP = 25; // m, Abstand der Pruefstellen entlang des Wegs
const HOOK = 0.2; // m, der Anker haengt knapp ausserhalb des Quaders, damit er ihn nicht selbst verdeckt

export function pathSamples(path, step = STEP) {
  const out = [];
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / step);
    for (let k = 0; k <= n; k++) out.push({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n });
  }
  return out;
}

const overlaps = (a, b) => Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
  && (a.base ?? 0) < top(b) && top(a) > (b.base ?? 0);
const free = (boxes, near) => boxes.every((a) => !near(a.x, a.z, Math.max(a.width, a.depth) / 2).some((b) => overlaps(a, b)));
const box = (kind, color, x, z, width, depth, base, height) => ({ kind, color, x, z, width, depth, base, height });
const point = (x, y, z) => ({ x, y, z, dx: 0, dz: 0, hold: true });

// Wasserturm: Gestell und Fass auf einem vorhandenen Dach; Anker an den vier Seiten oben am Fass
function waterTower(s, near) {
  const roofs = near(s.x, s.z, 50)
    .filter((b) => top(b) >= HOLD_MIN_Y - 12 && top(b) <= 90 && Math.min(b.width, b.depth) >= 8 && Math.hypot(b.x - s.x, b.z - s.z) <= 50)
    .sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z));
  for (const r of roofs) {
    const y = top(r);
    const boxes = [box('water', 0x4a3a2c, r.x, r.z, 3, 3, y, 7), box('water', 0xa8693a, r.x, r.z, 7, 7, y + 7, 7), box('water', 0x6e4426, r.x, r.z, 4, 4, y + 14, 2)];
    const h = 3.5 + HOOK;
    if (free(boxes, near)) return { boxes, points: [[h, 0], [-h, 0], [0, h], [0, -h]].map(([dx, dz]) => point(r.x + dx, y + 13.5, r.z + dz)) };
  }
  return null;
}

// Baukran: Turm vom Boden, Ausleger zur Wegstelle; Anker unter der Spitze und unter der Mitte des Auslegers
function crane(s, near, h = 60) {
  const arm = 24;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = s.x - dx * (arm - 4), z = s.z - dz * (arm - 4); // Fuss, die Spitze liegt kurz hinter der Wegstelle
    const mid = (d) => [x + dx * d, z + dz * d];
    const boxes = [box('crane', 0xf2b701, x, z, 2.5, 2.5, 0, h),
      box('crane', 0xf2b701, ...mid(1.25 + arm / 2), dx ? arm : 1.5, dz ? arm : 1.5, h - 2, 1.5),
      box('crane', 0x555a60, ...mid(-4), 4, 4, h - 3, 4)]; // Gegengewicht
    if (free(boxes, near)) return { boxes, points: [arm, arm / 2].map((d) => point(...[mid(d)[0], h - 2 - HOOK, mid(d)[1]])) };
  }
  return null;
}

// Heissluftballon: Korb und Huelle, Anker unter dem Korb. Steigt, bis er in kein Haus ragt
function balloon(s, near, h = 55) {
  for (let y = h; ; y += 10) {
    const boxes = [box('balloon', 0x7a4a22, s.x, s.z, 3, 3, y, 2), box('balloon', 0xe63946, s.x, s.z, 8, 8, y + 4, 3),
      box('balloon', 0xf4f1de, s.x, s.z, 13, 13, y + 7, 5), box('balloon', 0xe63946, s.x, s.z, 9, 9, y + 12, 3)];
    if (free(boxes, near)) return { boxes, points: [point(s.x, y - HOOK, s.z)] };
  }
}

// poles: vorhandene Masten, near: Gebaeude-Raster (grid.js). Ergebnis: { boxes (fuer die Physik), points (Anker) }
export function placeHolds(near, poles, paths = HOLD_PATHS) {
  const high = poles.filter((p) => p.y >= HOLD_MIN_Y);
  const boxes = [], points = [];
  const covered = (s, reach, minY) => [high, points].some((list) => list.some((p) => p.y >= minY && Math.hypot(p.x - s.x, p.z - s.z) <= reach));
  // hohe Wege: auch nicht in schon gesetzte Halte-Dinge bauen
  const nearAll = (x, z, r) => [...near(x, z, r), ...boxes];
  const kinds = [waterTower, crane, waterTower, crane, balloon];
  let count = 0;
  // Reihum die Arten und Hoehenstufen; passt eine nicht (kein Dach, kein Platz), die naechste, zuletzt immer ein Ballon
  for (const [pathId, path] of Object.entries(paths)) {
    const reach = holdReach(pathId);
    const special = HOLD_HIGH[pathId];
    const minY = special?.minY ?? HOLD_MIN_Y;
    for (const s of pathSamples(path)) {
      if (covered(s, reach, special ? minY : 0)) continue; // sonst zaehlt jeder Punkt: Masten sind vorgefiltert, Halte wie bisher
      const tiers = special?.tiers ?? HOLD_TIERS;
      const tier = tiers[count % tiers.length];
      let made = null;
      const makers = special ? [crane, balloon] : HOLD_BALLOON_ONLY.includes(pathId) ? [balloon] : [kinds[count % kinds.length], waterTower, crane, balloon];
      for (const make of makers) {
        made = make(s, special ? nearAll : near, tier);
        // der neue Halt muss die Stelle auch wirklich abdecken
        if (made && made.points.some((p) => p.y >= minY && Math.hypot(p.x - s.x, p.z - s.z) <= reach)) break;
      }
      const id = `halt${count++}`;
      boxes.push(...made.boxes.map((b, i) => ({ ...b, id: `${id}-${i}`, hold: true, source: 'estimate' })));
      points.push(...made.points);
    }
  }
  return { boxes, points };
}

export function createHolds(boxes) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), boxes.length);
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  boxes.forEach((b, i) => {
    mesh.setMatrixAt(i, matrix.makeScale(b.width, b.height, b.depth).setPosition(b.x, b.base + b.height / 2, b.z));
    mesh.setColorAt(i, color.set(b.color));
  });
  mesh.computeBoundingSphere();
  return mesh;
}
