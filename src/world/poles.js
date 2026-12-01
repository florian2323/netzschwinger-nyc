// Ausleger (Masten) an den Nordfassaden (-z): ragen waagerecht ueber die Strasse. Der Faden haengt sich bevorzugt daran,
// so liegt der Drehpunkt ueber der Strasse und der Schwung zieht nicht in die Wand (Florians Idee, wie im Comic).
import * as THREE from 'three';
import { top } from '../player/movement.js';

export const POLE_LENGTH = 4; // m
const SPACING = 30; // m, Abstand entlang der Fassade
const MIN_WIDTH = 8; // m, schmalere Fassaden bekommen keinen Mast
const ROW = 30; // m, Abstand der Reihen uebereinander
const FIRST_ROW = 15; // m ueber dem Boden
const TOP_GAP = 5; // m, so weit bleibt die oberste Reihe unter der Dachkante

const inside = (b, x, y, z) => Math.abs(x - b.x) < b.width / 2 && Math.abs(z - b.z) < b.depth / 2
  && y > (b.base ?? 0) && y < top(b);

// Reine Funktion: Mastspitzen [{ x, y, z }] (der Mast reicht von z + POLE_LENGTH bis z, die Fassade liegt bei z + POLE_LENGTH).
// near(x, z, r) liefert die Gebaeude in der Naehe (src/world/grid.js).
export function polePositions(buildings, near) {
  const out = [];
  for (const b of buildings) {
    const face = b.z - b.depth / 2;
    const count = b.width < MIN_WIDTH ? 0 : Math.max(1, Math.round(b.width / SPACING));
    for (let y = FIRST_ROW; y <= top(b) - TOP_GAP; y += ROW) {
      if (y < (b.base ?? 0)) continue;
      for (let i = 0; i < count; i++) {
        const x = b.x - b.width / 2 + (i + 0.5) * (b.width / count);
        const others = near(x, face, POLE_LENGTH + 2);
        // Die Strecke vor der Fassade muss frei sein, sonst steckt der Mast in einem Nachbarn (oder in einer gemeinsamen Wand)
        const free = [0.5, POLE_LENGTH / 2, POLE_LENGTH + 1].every((d) => !others.some((o) => inside(o, x, y, face - d)));
        if (free) out.push({ x, y, z: face - POLE_LENGTH });
      }
    }
  }
  return out;
}

export function createPoles(poles) {
  const material = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.6, roughness: 0.4 }); // Platzhalter, Aussehen entscheidet Florian
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.25, POLE_LENGTH), material, poles.length);
  const matrix = new THREE.Matrix4();
  poles.forEach((p, i) => mesh.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z + POLE_LENGTH / 2)));
  mesh.computeBoundingSphere();
  return mesh;
}
