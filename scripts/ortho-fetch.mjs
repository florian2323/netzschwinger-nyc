// Laedt ein Luftbild (Orthofoto) des Bundesstaats New York fuer den ganzen Boden.
// Aufruf: node scripts/ortho-fetch.mjs [--neu]   schreibt data/ortho/midtown.jpg und data/ortho/midtown.json (Grenzen in Laenge/Breite).
// Quelle: NYS ITS Geospatial Services, Dienst "Latest" (Aufnahmen 2022 bis 2025, etwa 30 cm). Hoechstens 4096 x 4096 Pixel je Abruf.
// Das Bild ist nordausgerichtet in Laenge/Breite (EPSG:4326): Laenge und Breite haengen linear von x und z ab,
// so dass das Spiel die Bildkoordinaten direkt aus der Lage berechnen kann (src/world/ortho.js).
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { bounds } from './nyc-fetch.mjs';

const URL = 'https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export';
const SIZE = 4096;
const FILE = 'data/ortho/midtown';

if (existsSync(`${FILE}.jpg`) && !process.argv.includes('--neu')) {
  console.log(`${FILE}.jpg ist schon da (--neu laedt neu).`);
} else {
  const b = bounds();
  // Seitenverhaeltnis wie der Boden in Metern, laengere Seite SIZE Pixel
  const ratio = ((b.east - b.west) * Math.cos(((b.north + b.south) / 2) * Math.PI / 180)) / (b.north - b.south);
  const [w, h] = ratio >= 1 ? [SIZE, Math.round(SIZE / ratio)] : [Math.round(SIZE * ratio), SIZE];
  const params = new URLSearchParams({
    bbox: `${b.west},${b.south},${b.east},${b.north}`, bboxSR: '4326', imageSR: '4326',
    size: `${w},${h}`, format: 'jpg', f: 'image',
  });
  const res = await fetch(`${URL}?${params}`);
  if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`Luftbild-Dienst antwortet mit ${res.status} ${res.headers.get('content-type')}`);
  mkdirSync('data/ortho', { recursive: true });
  writeFileSync(`${FILE}.jpg`, Buffer.from(await res.arrayBuffer()));
  writeFileSync(`${FILE}.json`, `${JSON.stringify({ ...b, width: w, height: h, source: 'NYS ITS Geospatial Services, Orthoimagery Latest' }, null, 2)}\n`);
  console.log(`${FILE}.jpg: ${w} x ${h} Pixel`);
}
