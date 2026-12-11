// Form der Brueckentuerme mit gotischen Doppelboegen (Brooklyn Bridge), ohne Grafik: dieselben Masse fuer die Zeichnung
// (bridge-details.js) und die Physik. Die Physik kennt nur achsparallele Quader, die Bruecke liegt schraeg zum Raster:
// Pfeiler, Sockel und Riegel werden deshalb aus kurzen Stuecken zusammengesetzt, deren Quader nur wenig ueberstehen.
export const GOTHIC = ['Brooklyn Bridge'];
const TOWER_REACH = 30; // m: Quader so nah an der Turmmitte gehoeren zum Turm
const PIECE = 3; // m Kantenlaenge der Stuecke im schraegen Turm (kleiner: genauer, aber mehr Quader)

export const axisOf = (b) => {
  const [t1, t2] = b.towers;
  const len = Math.hypot(t2.x - t1.x, t2.z - t1.z);
  return { ax: (t2.x - t1.x) / len, az: (t2.z - t1.z) / len };
};

// Quader eines Turms aus den OSM-Stuetzen: alle nahe der Turmmitte
export const towerBlocks = (supports, tower) => supports.filter((s) => Math.hypot(s.x - tower.x, s.z - tower.z) < TOWER_REACH);

// Ausdehnung der Quader quer zur und entlang der Achse
export function extent(blocks, tower, { ax, az }) {
  let cross = 0;
  let along = 0;
  for (const s of blocks) {
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const x = s.x + (dx * s.width) / 2 - tower.x;
      const z = s.z + (dz * s.depth) / 2 - tower.z;
      along = Math.max(along, Math.abs(x * ax + z * az));
      cross = Math.max(cross, Math.abs(-x * az + z * ax));
    }
  }
  return { cross: cross * 2, along: along * 2 };
}

// Boegen in der Turmansicht (quer u, Hoehe y): zwei Spitzboegen um u = +-c, Breite w, von bottom bis top (spring: Beginn
// der Rundung). width: Turmbreite quer zur Achse, height: Turmhoehe, deck: Fahrbahnhoehe.
const RISE = 1.1; // Hoehe der Rundung je Bogenbreite (ueber 0.87 = gleichseitiger Spitzbogen: schlanker, spitzer)
const STEPS = 5; // Stufen der Physik je Rundung
export function arches(width, height, deck) {
  const w = width * 0.27;
  const top = deck + (height - deck) * 0.72;
  return { w, top, bottom: deck - 3, spring: top - w * RISE, centers: [-width * 0.22, width * 0.22] };
}

// Halbe Breite der Oeffnung in Hoehe y: zwei Kreisboegen, die sich oben in einer Spitze treffen
export function archHalfWidth({ w, top, spring }, y) {
  if (y <= spring) return w / 2;
  const h = top - spring;
  const r = (h * h + (w / 2) ** 2) / w;
  return Math.max(0, Math.sqrt(Math.max(0, r * r - (Math.min(y, top) - spring) ** 2)) - (r - w / 2));
}

// Physik eines Turms: Quader fuer Sockel (unter den Boegen), drei Pfeiler, Riegel (ueber den Boegen) und die Stufen
// in den Zwickeln neben jeder Spitze
export function towerBoxes(bridge, tower, blocks, idPrefix) {
  const axis = axisOf(bridge);
  const { cross, along } = extent(blocks, tower, axis);
  const width = cross;
  const height = tower.top;
  const a = arches(width, height, bridge.deck[1].y);
  // Streifen quer zur Achse (u von, u bis) mit Hoehe (y von, y bis)
  const strips = [
    [-width / 2, width / 2, 0, a.bottom], // Sockel
    [-width / 2, a.centers[0] - a.w / 2, a.bottom, a.top], // aeusserer Pfeiler
    [a.centers[0] + a.w / 2, a.centers[1] - a.w / 2, a.bottom, a.top], // mittlerer Pfeiler
    [a.centers[1] + a.w / 2, width / 2, a.bottom, a.top], // aeusserer Pfeiler
    [-width / 2, width / 2, a.top, height], // Riegel ueber den Boegen
  ];
  const step = (a.top - a.spring) / STEPS;
  for (let j = 0; j < STEPS; j++) {
    const y0 = a.spring + j * step;
    const half = archHalfWidth(a, y0 + step / 2);
    for (const c of a.centers) {
      strips.push([c - a.w / 2, c - half, y0, y0 + step], [c + half, c + a.w / 2, y0, y0 + step]);
    }
  }
  const boxes = [];
  const { ax, az } = axis;
  const cx = -az; // quer zur Achse
  const cz = ax;
  for (const [u0, u1, y0, y1] of strips) {
    const nu = Math.max(1, Math.round((u1 - u0) / PIECE));
    const na = Math.max(1, Math.round(along / PIECE));
    const du = (u1 - u0) / nu;
    const da = along / na;
    for (let i = 0; i < nu; i++) for (let k = 0; k < na; k++) {
      const u = u0 + du * (i + 0.5);
      const t = -along / 2 + da * (k + 0.5);
      // achsparalleler Quader um das schraege Stueck du x da
      const w = Math.abs(du * cx) + Math.abs(da * ax);
      const d = Math.abs(du * cz) + Math.abs(da * az);
      boxes.push({
        id: `${idPrefix}-${boxes.length + 1}`, x: tower.x + u * cx + t * ax, z: tower.z + u * cz + t * az,
        width: w, depth: d, base: y0, height: y1 - y0, source: 'osm', use: 'bridge',
      });
    }
  }
  return boxes;
}

// Masten am Turm: die Stuecke sind schmaler als die Mindestbreite fuer Masten (poles.js MIN_WIDTH), daher hier aus der Form.
// An den Pfeilern vorn und hinten (entlang der Bruecke) und an beiden Aussenseiten; Richtung auf die naechste Rasterachse
// gerundet, wie alle Masten (Zeichnung und Anker kennen nur achsparallele Masten).
const POLE_LENGTH = 7; // m, wie poles.js
const POLE_ROWS = [45, 75]; // m
export function towerPoles(bridge, tower, blocks) {
  const axis = axisOf(bridge);
  const { cross, along } = extent(blocks, tower, axis);
  const { ax, az } = axis;
  const snap = (x, z) => (Math.abs(x) > Math.abs(z) ? { dx: Math.sign(x), dz: 0 } : { dx: 0, dz: Math.sign(z) });
  const out = [];
  const at = (u, t, y, dir) => {
    const fx = tower.x + u * -az + t * ax;
    const fz = tower.z + u * ax + t * az;
    const { dx, dz } = snap(dir.x, dir.z);
    out.push({ x: fx + dx * POLE_LENGTH, y, z: fz + dz * POLE_LENGTH, dx, dz });
  };
  const piers = [-cross / 2 + 2, 0, cross / 2 - 2]; // Mitte der Pfeiler, quer zur Achse
  for (const y of POLE_ROWS) {
    for (const side of [-1, 1]) {
      for (const u of piers) at(u, (side * along) / 2, y, { x: side * ax, z: side * az }); // vorn und hinten
      at((side * cross) / 2, 0, y, { x: side * -az, z: side * ax }); // Aussenseiten
    }
  }
  return out;
}
