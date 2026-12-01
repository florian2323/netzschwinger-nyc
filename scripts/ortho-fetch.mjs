// Laedt Luftbilder (Orthofotos) des Bundesstaats New York fuer den ganzen Boden, ein Bild je Kachel (ORTHO_TILES in osm-geo.mjs).
// Aufruf: node scripts/ortho-fetch.mjs [--neu]   schreibt data/ortho/<name>.jpg und data/ortho/<name>.json (Grenzen in Laenge/Breite).
// Quelle: NYS ITS Geospatial Services, Dienst "Latest" (Aufnahmen 2022 bis 2025, etwa 30 cm). Hoechstens 4096 x 4096 Pixel je Abruf.
// Jedes Bild ist nordausgerichtet in Laenge/Breite (EPSG:4326): Laenge und Breite haengen linear von x und z ab,
// so dass das Spiel die Bildkoordinaten direkt aus der Lage berechnen kann (src/world/ortho.js).
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { bounds } from './nyc-fetch.mjs';
import { ORTHO_TILES } from './osm-geo.mjs';

const URL = 'https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export';
const SIZE = 4096;

for (const tile of ORTHO_TILES) {
  const file = `data/ortho/${tile.name}`;
  if (existsSync(`${file}.jpg`) && !process.argv.includes('--neu')) {
    console.log(`${file}.jpg ist schon da (--neu laedt neu).`);
    continue;
  }
  const b = bounds(tile);
  // Seitenverhaeltnis in Grad (das Bild ist in Laenge/Breite gerastert), laengere Seite SIZE Pixel
  const ratio = (b.east - b.west) / (b.north - b.south);
  const [w, h] = ratio >= 1 ? [SIZE, Math.round(SIZE / ratio)] : [Math.round(SIZE * ratio), SIZE];
  const params = new URLSearchParams({
    bbox: `${b.west},${b.south},${b.east},${b.north}`, bboxSR: '4326', imageSR: '4326',
    size: `${w},${h}`, format: 'jpg', f: 'json',
  });
  // Der Dienst passt den Ausschnitt still an das Seitenverhaeltnis an: gespeichert wird der gelieferte Ausschnitt, nicht der angefragte
  const res = await fetch(`${URL}?${params}`);
  const info = res.ok ? await res.json() : null;
  if (!info?.href) throw new Error(`Luftbild-Dienst antwortet mit ${res.status} ${JSON.stringify(info?.error ?? '')}`);
  const img = await fetch(info.href);
  if (!img.ok || !img.headers.get('content-type')?.startsWith('image/')) throw new Error(`Luftbild-Download antwortet mit ${img.status}`);
  mkdirSync('data/ortho', { recursive: true });
  writeFileSync(`${file}.jpg`, Buffer.from(await img.arrayBuffer()));
  const e = info.extent;
  const meta = { north: e.ymax, south: e.ymin, west: e.xmin, east: e.xmax, width: info.width, height: info.height, source: 'NYS ITS Geospatial Services, Orthoimagery Latest' };
  writeFileSync(`${file}.json`, `${JSON.stringify(meta, null, 2)}\n`);
  console.log(`${file}.jpg: ${info.width} x ${info.height} Pixel`);
}
