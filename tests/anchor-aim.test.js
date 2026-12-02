// Den angepeilten Mast bekommen (Florian, Task 52): Fadenkreuz genau auf einem sichtbaren Mast in Reichweite, an vielen
// Stellen der echten Stadt: genau dieser wird gewaehlt. Vorher 10 von 300 Mal ein anderer im 6-Grad-Fangkegel.
import { it, expect } from 'vitest';
import { buildings, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { autoPole, findAnchor, MAX_WEB_DISTANCE } from '../src/player/web.js';
it('genau angepeilter, sichtbarer Mast wird gewaehlt', { timeout: 300000 }, () => {
  const near = createGrid(buildings);
  const poles = [...polePositions(buildings, near), ...towerPoles];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let tried = 0, wrong = 0, none = 0; const reasons = {};
  while (tried < 150) {
    const p = poles[Math.floor(rnd() * poles.length)];
    // Auge 30-120 m vor dem Mast, 10-60 m tiefer, ungefaehr vor der Fassade
    const d = 30 + rnd() * 90, a = (rnd() - 0.5) * 1.6;
    const eye = { x: p.x + (p.dx * Math.cos(a) + (p.dz ? Math.sin(a) : 0)) * d, y: p.y - 10 - rnd() * 50, z: p.z + (p.dz * Math.cos(a) + (p.dx ? Math.sin(a) : 0)) * d };
    if (eye.y < 5) continue;
    const dist = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z);
    if (dist > 145) continue;
    const dir = { x: (p.x - eye.x) / dist, y: (p.y - eye.y) / dist, z: (p.z - eye.z) / dist };
    const local = near(eye.x, eye.z, 160);
    if (local.some((b) => Math.abs(eye.x - b.x) <= b.width / 2 && Math.abs(eye.z - b.z) <= b.depth / 2 && eye.y >= (b.base ?? 0) && eye.y <= (b.base ?? 0) + b.height)) continue;
    // sichtbar? (nichts zwischen Auge und Mastspitze)
    const wall = findAnchor(eye, dir, local, dist, [], false);
    if (wall && wall.distance < dist - 0.5) continue;
    tried++;
    const got = autoPole(eye, dir, local, poles, MAX_WEB_DISTANCE);
    if (!got) { none++; continue; }
    if (got.x !== p.x || got.y !== p.y || got.z !== p.z) {
      wrong++;
      const ang = Math.acos(((got.x - eye.x) * dir.x + (got.y - eye.y) * dir.y + (got.z - eye.z) * dir.z) / got.distance) * 180 / Math.PI;
      const k = ang < 6 ? 'anderer Mast im 6-Grad-Kegel' : 'anderer Mast ausserhalb';
      reasons[k] = (reasons[k] ?? 0) + 1;
    }
  }
  expect({ wrong, none, reasons }).toEqual({ wrong: 0, none: 0, reasons: {} });
});
