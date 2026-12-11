// Statische Detail-Gruppen zusammenfassen: alle Mesh-Teile mit gleich aussehendem Material werden zu einem Mesh (ein
// Zeichenaufruf statt vieler). Gemessen (Task 47): Geländer, Kronenbögen und Statue kosteten bis 75 Zeichenaufrufe mehr als
// die schlichte Stadt. Task 236: auch Untergruppen (Uhren), Meshes mit mehreren Materialien (Leuchtschrift) und gleiche
// Materialien aus verschiedenen Bauwerken. Linien und Instanzen bleiben, wie sie sind.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Was das Bild eines Materials bestimmt. Texturen zaehlen nur als dieselbe Instanz.
function look(m) {
  return [m.type, m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.map?.uuid,
    m.side, m.flatShading, m.fog, m.vertexColors, m.transparent, m.opacity].join('|');
}

// Ecken start..start+count als eigene Geometrie (ohne Index)
function slice(g, start, count) {
  const part = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    part.setAttribute(name, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize, a.normalized));
  }
  return part;
}

// group: Gruppe ohne eigene Verschiebung. Ein Teil mit receiveShadow bleibt von Teilen ohne getrennt.
export function mergeByMaterial(group) {
  const buckets = new Map();
  const out = new THREE.Group();
  const parts = [];
  group.updateMatrixWorld(true);
  group.traverse((o) => { if (o !== group && !o.isGroup) parts.push(o); });
  for (const o of parts) {
    if (!o.isMesh || o.isInstancedMesh) { out.attach(o); continue; } // bleibt, wie es ist
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const faces = Array.isArray(o.material)
      ? g.groups.map((f) => [o.material[f.materialIndex], slice(g, f.start, Math.min(f.count, g.attributes.position.count - f.start))])
      : [[o.material, g]];
    for (const [material, geo] of faces) {
      const keep = material.vertexColors ? ['position', 'normal', 'uv', 'color'] : ['position', 'normal', 'uv'];
      for (const name of Object.keys(geo.attributes)) if (!keep.includes(name)) geo.deleteAttribute(name);
      geo.clearGroups();
      const key = `${look(material)}|${o.receiveShadow}`;
      if (!buckets.has(key)) buckets.set(key, { material, receiveShadow: o.receiveShadow, geos: [] });
      buckets.get(key).geos.push(geo);
    }
  }
  for (const { material, receiveShadow, geos } of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), material);
    mesh.castShadow = true;
    mesh.receiveShadow = receiveShadow;
    out.add(mesh);
  }
  return out;
}
