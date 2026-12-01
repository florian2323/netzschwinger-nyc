// Baut aus den Gebaeudedaten Quader: x und z sind die Mitte der Grundflaeche, der Quader beginnt auf y = base (Standard 0).
// Die Stadt ist in Stuecke von CHUNK x CHUNK m geteilt, je Stueck ein InstancedMesh (Instanzen eines Einheitswuerfels):
// wenige Zeichnungen, und Stuecke ausserhalb des Blickfelds (oder der Schattenkarte) zeichnet die Grafikkarte gar nicht.
// Ferne Stuecke bekommen ein einfacheres Material (updateDetail), siehe windows.js.
import * as THREE from 'three';

export const CHUNK = 400; // m

// Gruppe mit einem InstancedMesh je Stueck; userData.indices: welche Eintraege aus list das Stueck in welcher Reihenfolge enthaelt.
// materialsAt(x, z) liefert { near, far } fuer das Stueck um (x, z): Materialien fuer nahe und ferne Stuecke (main.js: je
// Luftbild-Kachel ein Paar). Ohne Angabe teilen sich alle Stuecke ein Paar. Farbe je Gebaeude kommt aus facade.js (instanceColor).
const pair = () => ({ near: new THREE.MeshStandardMaterial({ color: 0xffffff }), far: new THREE.MeshStandardMaterial({ color: 0xffffff }) });
export function createBuildings(list, materialsAt = ((shared) => () => shared)(pair())) {
  const cells = new Map();
  list.forEach((b, i) => {
    const key = `${Math.floor(b.x / CHUNK)}_${Math.floor(b.z / CHUNK)}`;
    if (!cells.has(key)) cells.set(key, { i: Math.floor(b.x / CHUNK), k: Math.floor(b.z / CHUNK), indices: [] });
    cells.get(key).indices.push(i);
  });
  const group = new THREE.Group();
  const matrix = new THREE.Matrix4();
  for (const { i: ci, k: ck, indices } of cells.values()) {
    const materials = materialsAt((ci + 0.5) * CHUNK, (ck + 0.5) * CHUNK);
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), materials.near, indices.length); // eigene Geometrie: Fassadendaten je Stueck
    indices.forEach((i, n) => {
      const b = list[i];
      mesh.setMatrixAt(n, matrix.makeScale(b.width, b.height, b.depth).setPosition(b.x, (b.base ?? 0) + b.height / 2, b.z));
    });
    mesh.computeBoundingSphere(); // sonst wird das Stueck nach der Huelle des Einheitswuerfels weggeschnitten
    mesh.computeBoundingBox();
    mesh.userData = { indices, ...materials };
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

// Ab dieser Entfernung ist eine Fensterachse (3,2 m) schmaler als 1/0,6 Pixel; dann zeichnet windows.js ohnehin
// nur noch den Mittelwert, das einfache Material sieht also gleich aus. pixelAngle: Blickwinkel je Bildpunkt (Bogenmass).
export const detailDistance = (pixelAngle) => (0.6 * 3.2) / pixelAngle;

// Nahe Stuecke: volles Material; ferne: einfaches. Schatten empfangen beide: bei tiefer Sonne reicht die Schattenkarte
// als Streifen bis etwa 3 km weit (sky.js), ausserhalb kostet die Abfrage kaum etwas.
const corner = new THREE.Vector3();
export function updateDetail(group, at, distance) {
  for (const mesh of group.children) {
    mesh.material = mesh.boundingBox.clampPoint(at, corner).distanceTo(at) > distance ? mesh.userData.far : mesh.userData.near;
  }
}
