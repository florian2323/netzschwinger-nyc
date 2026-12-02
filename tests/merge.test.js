// Detail-Gruppen zusammenfassen: ein Mesh je Material, Geometrie bleibt vollstaendig und an ihrem Ort.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mergeByMaterial } from '../src/world/merge.js';

describe('mergeByMaterial', () => {
  it('drei Quader mit zwei Materialien werden zwei Meshes, Linien bleiben', () => {
    const red = new THREE.MeshBasicMaterial();
    const blue = new THREE.MeshBasicMaterial();
    const g = new THREE.Group();
    for (const [m, x] of [[red, 0], [red, 10], [blue, 20]]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m);
      box.position.x = x;
      g.add(box);
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry()));
    const out = mergeByMaterial(g);
    const meshes = out.children.filter((c) => c.isMesh);
    expect(meshes).toHaveLength(2);
    expect(out.children.some((c) => c.isLineSegments)).toBe(true);
    const redMesh = meshes.find((m) => m.material === red);
    expect(redMesh.geometry.attributes.position.count).toBe(2 * 36); // zwei Quader, je 36 Ecken ohne Index
    redMesh.geometry.computeBoundingBox();
    expect(redMesh.geometry.boundingBox.max.x).toBeCloseTo(10.5, 6); // zweiter Quader an seinem Ort
  });
});
