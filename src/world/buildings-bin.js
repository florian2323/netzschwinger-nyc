// Gebaeude aus NYC Open Data als kompaktes Binaerformat (public/buildings.bin, geschrieben von scripts/buildings-pack.mjs).
// Statt 22 MB JSON im Spiel etwa 3 MB, die per fetch geladen werden.
// Aufbau (little endian): "NYCB", Version (u16), Anzahl (u32), dann je Gebaeude 15 Bytes:
//   x, z als i16 in halben Metern; width, depth als u16 in halben Metern; height als u16 in Dezimetern;
//   year als u16 (0 = unbekannt); floors als u16 in Hundertsteln (0 = unbekannt; es gibt 2,75); use als u8 (Index in USES).
// Danach die ids ohne "nyc" als UTF-8, durch Zeilenumbrueche getrennt. source ist immer "nyc".
const MAGIC = 'NYCB';
const VERSION = 1;
const HEAD = 10;
const RECORD = 15;
export const USES = ['residential', 'office', 'hotel', 'retail', 'other'];

export function encodeBuildings(list) {
  const ids = new TextEncoder().encode(list.map((b) => b.id.replace(/^nyc/, '')).join('\n'));
  const buf = new ArrayBuffer(HEAD + list.length * RECORD + ids.length);
  const v = new DataView(buf);
  [...MAGIC].forEach((c, i) => v.setUint8(i, c.charCodeAt(0)));
  v.setUint16(4, VERSION, true);
  v.setUint32(6, list.length, true);
  list.forEach((b, i) => {
    const o = HEAD + i * RECORD;
    if (b.source !== 'nyc' || b.base !== undefined || !USES.includes(b.use)) throw new Error(`${b.id}: passt nicht ins Format`);
    v.setInt16(o, b.x * 2, true);
    v.setInt16(o + 2, b.z * 2, true);
    v.setUint16(o + 4, b.width * 2, true);
    v.setUint16(o + 6, b.depth * 2, true);
    v.setUint16(o + 8, Math.round(b.height * 10), true);
    v.setUint16(o + 10, b.year ?? 0, true);
    v.setUint16(o + 12, Math.round((b.floors ?? 0) * 100), true);
    v.setUint8(o + 14, USES.indexOf(b.use));
  });
  new Uint8Array(buf, HEAD + list.length * RECORD).set(ids);
  return new Uint8Array(buf);
}

export function decodeBuildings(buffer) {
  const v = new DataView(buffer);
  const magic = String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3));
  if (magic !== MAGIC || v.getUint16(4, true) !== VERSION) throw new Error('buildings.bin: unbekanntes Format');
  const n = v.getUint32(6, true);
  const ids = new TextDecoder().decode(new Uint8Array(buffer, HEAD + n * RECORD)).split('\n');
  const list = new Array(n);
  for (let i = 0; i < n; i++) {
    const o = HEAD + i * RECORD;
    const b = {
      id: `nyc${ids[i]}`,
      x: v.getInt16(o, true) / 2,
      z: v.getInt16(o + 2, true) / 2,
      width: v.getUint16(o + 4, true) / 2,
      depth: v.getUint16(o + 6, true) / 2,
      height: v.getUint16(o + 8, true) / 10,
      source: 'nyc',
    };
    const year = v.getUint16(o + 10, true);
    const floors = v.getUint16(o + 12, true) / 100;
    if (year) b.year = year;
    b.use = USES[v.getUint8(o + 14)];
    if (floors) b.floors = floors;
    list[i] = b;
  }
  return list;
}
