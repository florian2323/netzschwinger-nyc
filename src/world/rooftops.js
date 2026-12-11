// Dachaufbauten (Task 184): Brüstungen, Technikhäuschen, Wassertanks auf Stelzen und vereinzelt Dachgärten auf flachen Dächern.
// Nur Bild, keine Physik: die Dächer bleiben flach zum Landen, höchstens 4 m hoch. Fest nach Gebäude-Id verteilt (gleich bei jedem Laden).
// Aufbauten halten Abstand zur Mitte des Dachs (Zielring, GOAL_RADIUS) und zum Rand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { top } from '../player/movement.js';
import { GOAL_RADIUS } from '../game/goals.js';
import { FLATIRON, HUDSON_YARDS, MSG, UNO, UN_ASSEMBLY, ROCKEFELLER, DAILY_NEWS, MET_LIFE, NY_LIFE, BOA, NEW_YORKER, SPIRAL } from './landmarks.js';

export const MAX_HEIGHT = 4; // m über dem Dach
const MIN_SIZE = 14; // m, kleinere Dächer bleiben leer
const RIM = 1.5; // m Abstand der Aufbauten zum Dachrand
const CENTER_CLEAR = GOAL_RADIUS + 1; // m um die Dachmitte bleibt frei (Zielring)
const PARAPET = { thick: 0.5, height: 0.9, color: 0xb9b4aa };
const HOUSE_COLORS = [0x8a8d8f, 0x9c8f80, 0x777b7e];
const GARDEN_COLOR = 0x5f8f4a;
export const TANK = { radius: 1.6, legs: 1.6, body: 2.0, cap: 0.4 }; // Gesamthöhe 4 m

// Zufall aus der Id: gleiche Folge bei jedem Laden
function rng(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Wahrzeichen (Daten von Hand oder eigene Aufsätze): bekommen keine Aufbauten. Chrysler, One WTC, Freiheitsstatue, 30 Hudson Yards (REPLACED in city.js) und die Ids aus landmarks.js.
const LANDMARKS = new Set(['nyc1036156', 'nyc1088469', 'nyc1000002', 'nyc1087229', FLATIRON, HUDSON_YARDS, MSG, UNO, UN_ASSEMBLY, ROCKEFELLER, DAILY_NEWS, MET_LIFE, NY_LIFE, BOA, NEW_YORKER, SPIRAL]);
const groupOf = (id) => id.replace(/-\d+$/, '');
// Quader aus NYC Open Data (Id "nycNNN" oder "nycNNN-<n>" mit n < 100), nicht aus einem Wahrzeichen; groß genug und hoch genug.
export function roofCandidates(buildings) {
  return buildings.filter((b) => /^nyc\d+(-\d{1,2})?$/.test(b.id) && !LANDMARKS.has(groupOf(b.id)) && b.width >= MIN_SIZE && b.depth >= MIN_SIZE && b.height >= 12);
}

const clearOfCenter = (cx, cz, hx, hz) => Math.hypot(Math.max(Math.abs(cx) - hx, 0), Math.max(Math.abs(cz) - hz, 0)) >= CENTER_CLEAR;

// Reine Funktion: [{ kind: 'box' | 'tank', x, y, z, sx, sy, sz, color }] (box: Mitte und Maße; tank: Fuß in (x, y, z))
export function rooftopItems(buildings) {
  const out = [];
  for (const b of roofCandidates(buildings)) {
    const r = rng(b.id);
    const y = top(b);
    const hw = b.width / 2, hd = b.depth / 2;
    const box = (cx, cz, sx, sy, sz, color) => out.push({ kind: 'box', x: b.x + cx, y: y + sy / 2, z: b.z + cz, sx, sy, sz, color });
    const roll = [r(), r(), r(), r(), r()];
    const flip = r() < 0.5 ? -1 : 1;
    if (roll[0] < 0.45) { // Brüstung rundum
      const { thick: t, height: h, color } = PARAPET;
      box(0, -hd + t / 2, b.width, h, t, color);
      box(0, hd - t / 2, b.width, h, t, color);
      box(-hw + t / 2, 0, t, h, b.depth - 2 * t, color);
      box(hw - t / 2, 0, t, h, b.depth - 2 * t, color);
    }
    const garden = roll[1] < 0.08 && Math.min(b.width, b.depth) >= 28;
    if (garden) { // Dachgarten: Streifen an der -x-Seite
      const w = 6;
      box(-hw + RIM + w / 2, 0, w, 0.3, b.depth - 2 * RIM - 2, GARDEN_COLOR);
    }
    const side = (hx, hz, k) => { // Ecke auf der +x-Seite, k = +1 oder -1 für die z-Seite
      const cx = hw - RIM - hx, cz = k * (hd - RIM - hz);
      return Math.abs(cx) + hx <= hw - RIM && clearOfCenter(cx, cz, hx, hz) ? { cx, cz } : null;
    };
    if (roll[2] < 0.35) { // Technikhäuschen
      const sx = 4 + r() * 3, sz = 3 + r() * 2, sy = 2.5 + r();
      const p = side(sx / 2, sz / 2, flip);
      if (p) box(p.cx, p.cz, sx, sy, sz, HOUSE_COLORS[Math.floor(roll[3] * HOUSE_COLORS.length)]);
    }
    if (roll[4] < 0.25 || (garden && roll[4] < 0.5)) { // Wassertank
      const p = side(TANK.radius, TANK.radius, -flip);
      if (p) out.push({ kind: 'tank', x: b.x + p.cx, y, z: b.z + p.cz });
    }
  }
  return out;
}

// Wassertank: vier Stelzen, Holzfass, Kegeldach (Farben als Eckfarben, ein gemeinsames Mesh)
export function tankGeometry() {
  const { radius: R, legs, body, cap } = TANK;
  const paint = (g, hex) => {
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    return g.index ? g.toNonIndexed() : g;
  };
  const parts = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    parts.push(paint(new THREE.BoxGeometry(0.2, legs, 0.2).translate(sx * R * 0.7, legs / 2, sz * R * 0.7), 0x4a4038));
  }
  parts.push(paint(new THREE.CylinderGeometry(R, R, body, 10).translate(0, legs + body / 2, 0), 0x8b5e3c));
  parts.push(paint(new THREE.ConeGeometry(R * 1.05, cap, 10).translate(0, legs + body + cap / 2, 0), 0x5a4030));
  return mergeGeometries(parts);
}

export const TILE = 500; // m, Kantenlaenge der Kacheln, nach denen weggelassen wird (Task 235)

// Instanzen eines Mesh nach Kacheln sortiert ablegen, damit updateRooftops je Kachel am Stueck kopieren kann
function byTile(list) {
  const tiles = new Map();
  for (const o of list) {
    const key = `${Math.floor(o.x / TILE)}:${Math.floor(o.z / TILE)}`;
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(o);
  }
  return [...tiles.values()];
}

// Volle Daten und Huelle je Kachel merken; im Mesh stehen danach nur die Kacheln im Blick (anfangs alle)
function prepareCulling(mesh, groups) {
  const all = { matrix: mesh.instanceMatrix.array.slice(), color: mesh.instanceColor?.array.slice() };
  const part = new THREE.Box3(), m = new THREE.Matrix4();
  mesh.geometry.computeBoundingBox();
  let start = 0;
  const tiles = groups.map((g) => {
    const box = new THREE.Box3();
    for (let i = start; i < start + g.length; i++) {
      mesh.getMatrixAt(i, m);
      box.union(part.copy(mesh.geometry.boundingBox).applyMatrix4(m));
    }
    const tile = { box, start, count: g.length };
    start += g.length;
    return tile;
  });
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  mesh.userData = { all, tiles, shown: '1'.repeat(tiles.length) };
}

const frustum = new THREE.Frustum();
const view = new THREE.Matrix4();

// Vor jedem Bild: nur die Kacheln zeichnen, die im Blick liegen. Kopiert wird nur, wenn sich die Auswahl aendert.
export function updateRooftops(group, camera) {
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const mesh of group.children) {
    const { all, tiles } = mesh.userData;
    let shown = '';
    for (const t of tiles) shown += frustum.intersectsBox(t.box) ? '1' : '0';
    if (shown === mesh.userData.shown) continue;
    mesh.userData.shown = shown;
    let count = 0;
    tiles.forEach((t, i) => {
      if (shown[i] === '0') return;
      mesh.instanceMatrix.array.set(all.matrix.subarray(t.start * 16, (t.start + t.count) * 16), count * 16);
      if (all.color) mesh.instanceColor.array.set(all.color.subarray(t.start * 3, (t.start + t.count) * 3), count * 3);
      count += t.count;
    });
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (all.color) mesh.instanceColor.needsUpdate = true;
  }
}

// Zwei InstancedMesh (Quader, Tanks): zusammen 2 Zeichenaufrufe für die ganze Stadt
export function createRooftops(buildings) {
  const items = rooftopItems(buildings);
  const boxTiles = byTile(items.filter((i) => i.kind === 'box'));
  const tankTiles = byTile(items.filter((i) => i.kind === 'tank'));
  const boxes = boxTiles.flat();
  const tanks = tankTiles.flat();
  const group = new THREE.Group();
  const m = new THREE.Matrix4();
  const color = new THREE.Color();
  const boxMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff }), Math.max(boxes.length, 1));
  boxMesh.count = boxes.length;
  boxes.forEach((o, i) => {
    boxMesh.setMatrixAt(i, m.makeScale(o.sx, o.sy, o.sz).setPosition(o.x, o.y, o.z));
    boxMesh.setColorAt(i, color.set(o.color));
  });
  const tankMesh = new THREE.InstancedMesh(tankGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true }), Math.max(tanks.length, 1));
  tankMesh.count = tanks.length;
  tanks.forEach((o, i) => tankMesh.setMatrixAt(i, m.makeTranslation(o.x, o.y, o.z)));
  for (const mesh of [boxMesh, tankMesh]) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.count) mesh.computeBoundingSphere(); // sonst wird nach der Hülle des Einheitswürfels weggeschnitten
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  prepareCulling(boxMesh, boxTiles); // nach computeBoundingSphere: die Huelle bleibt die aller Instanzen
  prepareCulling(tankMesh, tankTiles);
  group.userData = { boxes: boxes.length, tanks: tanks.length };
  return group;
}
