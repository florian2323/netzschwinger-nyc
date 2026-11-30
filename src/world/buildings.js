// Baut aus den Gebaeudedaten Quader: x und z sind die Mitte der Grundflaeche, der Quader beginnt auf y = base (Standard 0).
// Alle Quader sind Instanzen eines Einheitswuerfels in einem InstancedMesh: eine Zeichnung statt Tausender.
import * as THREE from 'three';

export function createBuildings(list) {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff }); // Farbe je Gebaeude kommt aus facade.js (instanceColor)
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
  const matrix = new THREE.Matrix4();
  list.forEach((b, i) => {
    matrix.makeScale(b.width, b.height, b.depth).setPosition(b.x, (b.base ?? 0) + b.height / 2, b.z);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.computeBoundingSphere(); // sonst wird die Stadt nach der Huelle des Einheitswuerfels weggeschnitten
  return mesh;
}
