// Statische Detail-Gruppen zusammenfassen: alle Meshes mit demselben Material werden zu einem Mesh (ein Zeichenaufruf statt
// vieler). Gemessen (Task 47): Geländer, Kronenbögen und Statue kosteten bis 75 Zeichenaufrufe mehr als die schlichte Stadt.
// Meshes mit mehreren Materialien und Linien bleiben, wie sie sind.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// group: flache Gruppe (Teile direkt darunter, Gruppe selbst ohne Verschiebung)
export function mergeByMaterial(group) {
  const byMaterial = new Map();
  const out = new THREE.Group();
  for (const o of [...group.children]) {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) { out.add(o); continue; } // bleibt, wie es ist
    o.updateMatrix();
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrix);
    const keep = o.material.vertexColors ? ['position', 'normal', 'uv', 'color'] : ['position', 'normal', 'uv'];
    for (const name of Object.keys(g.attributes)) if (!keep.includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
    byMaterial.get(o.material).push(g);
  }
  for (const [material, geos] of byMaterial) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), material);
    mesh.castShadow = true;
    out.add(mesh);
  }
  return out;
}
