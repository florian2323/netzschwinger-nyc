// Umrechnung zwischen Laenge/Breite und Spielkoordinaten (Meter), dazu das Kachelraster.
// Ursprung: Empire State Building. Achsen am Strassenraster von Manhattan ausgerichtet:
// -z zeigt entlang der Avenues nach "Norden" (etwa 29 Grad oestlich von geografisch Nord), +x entlang der Streets nach Osten.
export const ORIGIN = { lat: 40.748440, lon: -73.985664 };
export const GRID_ANGLE_DEG = 29;
export const TILE_SIZE = 250; // m
export const TILE_RANGE = 4; // Kacheln -4..4 in x und z, also 9 x 9 (2250 m)

// Boden des Spiels (Rechteck in Spielkoordinaten): Midtown, nach Westen ueber den Hudson River (anderes Ufer bei x = -3300 bis -1740), nach Osten ueber den East River (Lower East Side reicht bis x = 2600),
// nach Norden bis in den Central Park (Suedrand bei z = -2050, 59th Street), nach Sueden in den Hafen (Battery bei z = 5670, Governors Island 6600 bis 7700, Freiheitsstatue bei -1140 / 8160).
export const GROUND = { minX: -3200, maxX: 3300, minZ: -2700, maxZ: 8600 };
// Luftbild in Kacheln: data/ortho/<name>.jpg und .json. Aufloesung je Kachel nach Bebauung (scripts/ortho-fetch.mjs):
// scharf, wo viele Daecher sind, grob ueber Wasser (spart Grafikspeicher)
const ORTHO_COLS = 3;
const ORTHO_ROWS = 4;
export const ORTHO_TILES = [];
for (let r = 0; r < ORTHO_ROWS; r++) {
  for (let c = 0; c < ORTHO_COLS; c++) {
    const w = (GROUND.maxX - GROUND.minX) / ORTHO_COLS;
    const d = (GROUND.maxZ - GROUND.minZ) / ORTHO_ROWS;
    ORTHO_TILES.push({ name: `ortho-${r}-${c}`, minX: GROUND.minX + c * w, maxX: GROUND.minX + (c + 1) * w, minZ: GROUND.minZ + r * d, maxZ: GROUND.minZ + (r + 1) * d });
  }
}

const R = 6371000; // Erdradius in m; fuer wenige Kilometer genau genug
const RAD = Math.PI / 180;
const theta = GRID_ANGLE_DEG * RAD;
const avenue = { e: Math.sin(theta), n: Math.cos(theta) }; // Richtung der Avenues
const street = { e: Math.cos(theta), n: -Math.sin(theta) }; // Richtung der Streets

export function toLocal(lat, lon) {
  const e = (lon - ORIGIN.lon) * RAD * R * Math.cos(ORIGIN.lat * RAD);
  const n = (lat - ORIGIN.lat) * RAD * R;
  return { x: e * street.e + n * street.n, z: -(e * avenue.e + n * avenue.n) };
}

export function toLatLon(x, z) {
  const e = x * street.e - z * avenue.e;
  const n = x * street.n - z * avenue.n;
  return { lat: ORIGIN.lat + n / R / RAD, lon: ORIGIN.lon + e / (R * Math.cos(ORIGIN.lat * RAD)) / RAD };
}

// Kachel "i_k" (z. B. "0_0", "-1_2"): Mitte bei (i * 250, k * 250)
export function parseTile(name) {
  const m = /^(-?\d+)_(-?\d+)$/.exec(name ?? '');
  if (!m) throw new Error(`Kachelname "${name}" ungueltig, erwartet z. B. 0_0 oder -1_2`);
  const [i, k] = [Number(m[1]), Number(m[2])];
  if (Math.abs(i) > TILE_RANGE || Math.abs(k) > TILE_RANGE) throw new Error(`Kachel ${name} liegt ausserhalb von -${TILE_RANGE}..${TILE_RANGE}`);
  return { i, k, minX: i * TILE_SIZE - TILE_SIZE / 2, maxX: i * TILE_SIZE + TILE_SIZE / 2, minZ: k * TILE_SIZE - TILE_SIZE / 2, maxZ: k * TILE_SIZE + TILE_SIZE / 2 };
}

export const allTiles = () => {
  const list = [];
  for (let k = -TILE_RANGE; k <= TILE_RANGE; k++) for (let i = -TILE_RANGE; i <= TILE_RANGE; i++) list.push(`${i}_${k}`);
  return list;
};
