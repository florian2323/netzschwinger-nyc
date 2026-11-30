// Baut aus den Gebaeudedaten Quader: x und z sind die Mitte der Grundflaeche, der Quader beginnt auf y = base (Standard 0).
import * as THREE from 'three';

export function createBuildings(list) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: 0xa0a0a0 }); // Platzhalter, Farbe entscheidet Florian spaeter
  for (const b of list) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height, b.depth), material);
    mesh.position.set(b.x, (b.base ?? 0) + b.height / 2, b.z);
    mesh.name = b.id;
    group.add(mesh);
  }
  return group;
}
