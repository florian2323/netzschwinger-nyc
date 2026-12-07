// Wie stark faellt ein Bauwerk im Bild auf? Aufruf: node scripts/bild-vergleich.mjs <ohne.png> <mit.png>
// Zaehlt Pixel, deren Helligkeit (0..255) sich durch das Bauwerk um mehr als 20 aendert, und deren mittlere Aenderung (Task 145).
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

const [a, b] = process.argv.slice(2).map(readPng);
const lum = ([r, g, bl]) => 0.2126 * r + 0.7152 * g + 0.0722 * bl;
let n = 0, sum = 0;
for (let y = 100; y < a.h; y++) { // oberhalb liegt nur Himmel und Anzeige
  for (let x = 0; x < a.w; x++) {
    const d = Math.abs(lum(a.at(x, y)) - lum(b.at(x, y)));
    if (d > 20) { n++; sum += d; }
  }
}
console.log(`${n} Pixel deutlich anders, im Mittel um ${n ? (sum / n).toFixed(1) : 0}`);
