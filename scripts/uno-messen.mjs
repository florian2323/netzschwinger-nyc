// Misst, wie stark sich das UNO-Hauptquartier (Task 126) im ESB-Ostbild von seiner Umgebung abhebt.
// Aufruf: node scripts/uno-messen.mjs <bild.png>   (Bild: freeze(1,443,-1.5, 1000,300,-1.5), 60 Grad, 1000x557)
// Der Umriss der Scheibe wird mit der Kamera aus main.js nachgerechnet. Gemessen wird die mittlere Helligkeit (0..255) im Umriss
// und in einem Ring von 20 Pixel darum; Unterschied = innen minus Ring. Verdeckung durch Häuser davor bleibt (vorher/nachher gleich).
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

const [, , bild] = process.argv;
const img = readPng(bild);
const cam = [1, 443, -1.5], tgt = [1000, 300, -1.5];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const fwd = norm(sub(tgt, cam)), right = norm(cross(fwd, [0, 1, 0])), up = cross(right, fwd);
const f = 1 / Math.tan(Math.PI / 6);
const proj = (p) => {
  const d = sub(p, cam), z = dot(d, fwd);
  return [img.w / 2 + (dot(d, right) / z) * f * (img.h / 2), img.h / 2 - (dot(d, up) / z) * f * (img.h / 2)];
};
// Hauptquader der Scheibe (x 1076..1129, z -889..-859, Höhe 154 m)
const pts = [];
for (const x of [1076, 1129]) for (const z of [-889, -859]) for (const y of [0, 154]) pts.push(proj([x, y, z]));
const x0 = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[0])))), x1 = Math.min(img.w - 1, Math.ceil(Math.max(...pts.map((p) => p[0]))));
const y0 = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1])))), y1 = Math.min(img.h - 1, Math.ceil(Math.max(...pts.map((p) => p[1]))));
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
let inn = 0, ni = 0, out = 0, no = 0;
const R = 20;
for (let y = Math.max(0, y0 - R); y <= Math.min(img.h - 1, y1 + R); y++) {
  for (let x = Math.max(0, x0 - R); x <= Math.min(img.w - 1, x1 + R); x++) {
    const l = lum(img.at(x, y));
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) { inn += l; ni++; } else { out += l; no++; }
  }
}
console.log(`Umriss x ${x0}..${x1}, y ${y0}..${y1} (${ni} Pixel)`);
console.log(`innen ${(inn / ni).toFixed(1)}, Ring ${(out / no).toFixed(1)}, Unterschied ${(inn / ni - out / no).toFixed(1)}`);
