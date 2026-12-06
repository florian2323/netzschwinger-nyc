// Misst, wie viel von einer Zeichnung (Task 129) auf einem Spielbild zu sehen ist.
// Aufruf: node scripts/zeichnung-messen.mjs <bild.png> <x0> <y0> <x1> <y1> [kopf-bis-y]
// Das Rechteck sitzt eng um die Figur (am Bild abgelesen; ein Unterschied zu einem Bild ohne Figur taugt nicht, weil die
// Hinter-Sicht die Kamera verschiebt). Gezählt wird je Farbe der Testzeichnung (Streifen/Zeichen: rot, gelb, grün, blau; Gesicht: dunkel, rot)
// der Anteil an den Figurpunkten, im Kopf (obere 15 % der Figur) und im Rumpf getrennt. Rot ist unsicher: Hände und Stiefel
// der Figur sind auch rot.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function readPng(path) {
  const b = readFileSync(path);
  let pos = 8, w = 0, h = 0, bpp = 4;
  const idat = [];
  while (pos < b.length) {
    const len = b.readUInt32BE(pos), type = b.toString('ascii', pos + 4, pos + 8), data = b.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bpp = data[9] === 6 ? 4 : 3; if (data[8] !== 8) throw new Error('nur 8 Bit'); }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(w * h * bpp);
  const stride = w * bpp;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i];
      const a = i >= bpp ? px[y * stride + i - bpp] : 0;
      const up = y ? px[(y - 1) * stride + i] : 0;
      const c = i >= bpp && y ? px[(y - 1) * stride + i - bpp] : 0;
      const p = a + up - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      px[y * stride + i] = (x + [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][f]) & 255;
    }
  }
  return { w, h, bpp, at: (x, y) => [px[(y * w + x) * bpp], px[(y * w + x) * bpp + 1], px[(y * w + x) * bpp + 2]] };
}

function hsv([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let hue = 0;
  if (d) hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: hue * 60, s: max ? d / max : 0, v: max / 255 };
}
const KLASSEN = {
  rot: ({ h, s, v }) => s > 0.5 && v > 0.35 && (h < 15 || h > 345),
  gelb: ({ h, s, v }) => s > 0.5 && v > 0.35 && h >= 40 && h <= 65,
  gruen: ({ h, s, v }) => s > 0.4 && v > 0.25 && h >= 90 && h <= 150,
  blau: ({ h, s, v }) => s > 0.5 && v > 0.3 && h >= 200 && h <= 235,
  dunkel: ({ v }) => v < 0.18,
};

const [pfad, ...box] = process.argv.slice(2);
const [x0, y0, x1, y1, kopfBis = y0 + (y1 - y0) * 0.15] = box.map(Number);
const bild = readPng(pfad);
const punkte = [];
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) punkte.push([x, y, bild.at(x, y)]);
const zaehle = (liste) => Object.fromEntries(Object.entries(KLASSEN).map(([k, f]) => [k, liste.length ? +(liste.filter(([, , c]) => f(hsv(c))).length / liste.length * 100).toFixed(1) : 0]));
const kopf = punkte.filter(([, y]) => y <= kopfBis), rumpf = punkte.filter(([, y]) => y > kopfBis);
console.log(JSON.stringify({ bild: pfad, box: [x0, y0, x1, y1], punkte: punkte.length, anteilProzent: { gesamt: zaehle(punkte), kopf: zaehle(kopf), rumpf: zaehle(rumpf) } }));
