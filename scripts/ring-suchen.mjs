// Task 190: sucht Stellen fuer freie Zielringe (Gasse unter den Daechern). Aufruf: node scripts/ring-suchen.mjs
import { buildings } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { top } from '../src/player/movement.js';

const near = createGrid(buildings);
export const hit = (x, y, z, pad = 0) => near(x, z, 6).some((b) => Math.abs(b.x - x) <= b.width / 2 + pad && Math.abs(b.z - z) <= b.depth / 2 + pad && y >= (b.base ?? 0) - pad && y <= top(b) + pad);
export const ringFree = (x, y, z, r = 5, pad = 2) => {
  for (let a = 0; a < 360; a += 15) for (let k = 0; k <= r + pad; k += 1.5) for (const dx of [-3, 0, 3]) {
    if (hit(x + dx, y + Math.sin((a * Math.PI) / 180) * k, z + Math.cos((a * Math.PI) / 180) * k)) return false;
  }
  return true;
};
if (process.env.SUCHE) {
  const found = [];
  const Y = 14;
  for (let x = -700; x <= 700; x += 20) for (let z = -1600; z <= 700; z += 4) {
    if (!ringFree(x, Y, z)) continue;
    // Gasse: 60 m Flugbahn davor und dahinter frei, Daecher links und rechts hoch
    let lane = true;
    for (let d = -60; d <= 60; d += 10) if (hit(x + d, Y, z) || hit(x + d, Y, z - 4) || hit(x + d, Y, z + 4)) lane = false;
    if (!lane) continue;
    const wall = (s) => { let m = 0; for (let k = 8; k <= 30; k += 2) m = Math.max(m, hit(x, 40, z + s * k) ? 1 : 0); return m; };
    const hi = (s) => [8, 12, 18].every((k) => { const bs = near(x, z + s * k, 4).filter((b) => Math.abs(b.x - x) <= b.width / 2 && Math.abs(b.z - (z + s * k)) <= b.depth / 2); return bs.some((b) => top(b) >= 35); });
    if (hi(1) && hi(-1)) found.push({ x, z });
  }
  console.log(found.length, JSON.stringify(found.slice(0, 80)));
}
