// Ausleger (Masten) an allen Fassaden: ragen waagerecht ueber die Strasse. Der Faden haengt sich bevorzugt daran,
// so liegt der Drehpunkt ueber der Strasse und der Schwung zieht nicht in die Wand (Florians Idee, wie im Comic).
import * as THREE from 'three';
import { top } from '../player/movement.js';

export const POLE_LENGTH = 7; // m
const THICKNESS = 0.7; // m, dick genug, dass man die Masten von weitem sieht
const SPACING = 30; // m, Abstand entlang der Fassade in der Dachreihe
const MID_SPACING = 60; // m, Abstand entlang der Fassade in den Zwischenreihen (Florian, Task 56: dazwischen zu viele)
const CANYON = 25; // m: steht gegenueber naeher ein Haus (Strassenschlucht), entfallen die Zwischenreihen
const MIN_WIDTH = 8; // m, schmalere Fassaden bekommen keinen Mast
const ROW = 60; // m, Abstand der Zwischenreihen uebereinander (vorher 30, Task 56)
const FIRST_ROW = 45; // m ueber dem Boden (15 m war zu tief: der Bogen reichte bis auf die Strasse)
const TOP_GAP = 5; // m, so weit bleibt die oberste regelmaessige Reihe unter der Dachkante
const ROOF_GAP = 2; // m: Dachreihe so weit unter der Dachkante (Florian: zwischen niedrigen Haeusern fehlten hohe Anker)
const ROOF_MIN = 30; // m, niedrigere Haeuser bekommen keine Dachreihe (der Bogen reichte sonst auf die Strasse)
const ROOF_SPACING = 10; // m, so nah ueber der obersten Reihe ist eine Dachreihe ueberfluessig
const SIDES = [{ dx: 0, dz: -1 }, { dx: 0, dz: 1 }, { dx: -1, dz: 0 }, { dx: 1, dz: 0 }]; // Fassaden nach -z, +z, -x, +x

const inside = (b, x, y, z) => Math.abs(x - b.x) < b.width / 2 && Math.abs(z - b.z) < b.depth / 2
  && y > (b.base ?? 0) && y < top(b);

// Reine Funktion: Masten [{ x, y, z, dx, dz }]. (x, y, z) ist die Spitze, (dx, dz) die Richtung von der Fassade weg;
// der Mast beginnt POLE_LENGTH hinter der Spitze an der Fassade. near(x, z, r) liefert Gebaeude in der Naehe (grid.js).
export function polePositions(buildings, near) {
  const out = [];
  for (const b of buildings) {
    if (b.hold || b.screen) continue; // Wassertuerme, Kraene, Ballons haben eigene Anker (holds.js); keine Masten an Glasschirmen
    for (const { dx, dz } of SIDES) {
      const along = dx === 0 ? b.width : b.depth; // Laenge der Fassade
      if (along < MIN_WIDTH) continue;
      const rows = []; // [Hoehe, Abstand entlang]
      const roof = top(b) - ROOF_GAP;
      // Zwischenreihen nicht in Strassenschluchten: gegenueber steht ein Haus naeher als CANYON
      const mid = { x: b.x + (dx * b.width) / 2, z: b.z + (dz * b.depth) / 2 };
      const canyon = (y) => near(mid.x + dx * CANYON / 2, mid.z + dz * CANYON / 2, CANYON / 2).some((o) => o !== b
        && [4, CANYON / 2, CANYON].some((d) => inside(o, mid.x + dx * d, y, mid.z + dz * d)));
      for (let y = FIRST_ROW; y <= top(b) - TOP_GAP; y += ROW) if (y >= (b.base ?? 0) && roof - y >= ROOF_SPACING && !canyon(y)) rows.push([y, MID_SPACING]);
      if (top(b) >= ROOF_MIN) rows.push([roof, SPACING]); // oben immer eine Reihe (Florian)
      else if (rows.length === 0 && top(b) - TOP_GAP >= FIRST_ROW) rows.push([FIRST_ROW, SPACING]);
      for (const [y, spacing] of rows) {
        const count = Math.max(1, Math.round(along / spacing));
        for (let i = 0; i < count; i++) {
          const s = -along / 2 + (i + 0.5) * (along / count); // Stelle entlang der Fassade
          const fx = b.x + (dx === 0 ? s : (dx * b.width) / 2); // Fusspunkt an der Fassade
          const fz = b.z + (dz === 0 ? s : (dz * b.depth) / 2);
          const others = near(fx, fz, POLE_LENGTH + 2);
          // Die Strecke vor der Fassade muss frei sein, sonst steckt der Mast in einem Nachbarn (oder in einer gemeinsamen Wand)
          const free = [0.5, POLE_LENGTH / 2, POLE_LENGTH + 1].every((d) => !others.some((o) => inside(o, fx + dx * d, y, fz + dz * d)));
          if (free) out.push({ x: fx + dx * POLE_LENGTH, y, z: fz + dz * POLE_LENGTH, dx, dz });
        }
      }
    }
  }
  return out;
}

// Erfundene freistehende Masten (Arm auf einem Pfosten) an der Nordspitze: Westlich von x = -1850 steht dort nichts, was
// das Seil haelt (Task 79). Eine Reihe vom letzten hohen Halt bis zum Zielpunkt, abwechselnd links und rechts des Wegs.
const PARK_FROM = { x: -1800, z: -14750 };
const PARK_TO = { x: -2549, z: -14931 }; // Zielpunkt Inwood (scripts/island-ends.mjs)
const PARK_FIRST = 90; // m ab PARK_FROM
const PARK_SPACING = 50; // m
const PARK_SIDE = 18; // m, Spitze neben der Wegmitte
export const PARK_HEIGHT = 60; // m

// ?inwood=a: alte Welt ohne diese Masten
export function parkPoles(search = globalThis.location?.search ?? '') {
  if (new URLSearchParams(search).get('inwood') === 'a') return [];
  const length = Math.hypot(PARK_TO.x - PARK_FROM.x, PARK_TO.z - PARK_FROM.z);
  const out = [];
  for (let s = PARK_FIRST, i = 0; s <= length; s += PARK_SPACING, i++) {
    const dz = i % 2 ? 1 : -1; // Arm zeigt zur Wegmitte (der Weg laeuft fast entlang x)
    out.push({
      x: PARK_FROM.x + ((PARK_TO.x - PARK_FROM.x) * s) / length,
      y: PARK_HEIGHT,
      z: PARK_FROM.z + ((PARK_TO.z - PARK_FROM.z) * s) / length - dz * PARK_SIDE,
      dx: 0, dz, post: true,
    });
  }
  return out;
}

export function createPoles(poles) {
  const material = new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 0.5, roughness: 0.35 }); // hell, hebt sich von den Fassaden ab
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(THICKNESS, THICKNESS, POLE_LENGTH), material, poles.length);
  const matrix = new THREE.Matrix4();
  poles.forEach((p, i) => {
    matrix.makeRotationY(p.dx === 0 ? 0 : Math.PI / 2); // Box liegt entlang z, an x-Fassaden gedreht
    matrix.setPosition(p.x - (p.dx * POLE_LENGTH) / 2, p.y, p.z - (p.dz * POLE_LENGTH) / 2);
    mesh.setMatrixAt(i, matrix);
  });
  // Kein Schattenwurf: 30 000 Masten in der Schattenkarte machten jedes Neuzeichnen der Schatten (alle 25 m Bewegung)
  // etwa 70-mal so teuer, das Bild ruckelte beim Schwingen ab und zu (Florian; gemessen 96 statt 1,4 ms je Bild)
  mesh.computeBoundingSphere();
  const free = poles.filter((p) => p.post);
  if (free.length) { // Pfosten vom Boden bis zum Arm, nur Grafik (wie die Arme ohne Zusammenstoss)
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(THICKNESS * 2, 1, THICKNESS * 2), material, free.length);
    const scale = new THREE.Matrix4();
    free.forEach((p, i) => {
      const height = p.y + THICKNESS / 2;
      scale.makeScale(1, height, 1).setPosition(p.x - p.dx * POLE_LENGTH, height / 2, p.z - p.dz * POLE_LENGTH);
      posts.setMatrixAt(i, scale);
    });
    posts.computeBoundingSphere();
    mesh.add(posts);
  }
  return mesh;
}
