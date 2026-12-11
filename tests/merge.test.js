// Detail-Gruppen zusammenfassen: ein Mesh je Material, Geometrie bleibt vollstaendig und an ihrem Ort.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mergeByMaterial } from '../src/world/merge.js';

describe('mergeByMaterial', () => {
  it('drei Quader mit zwei Materialien werden zwei Meshes, Linien bleiben', () => {
    const red = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const blue = new THREE.MeshBasicMaterial({ color: 0x0000ff });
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

describe('mergeByMaterial, Task 236', () => {
  const box = (material, x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    m.position.x = x;
    return m;
  };
  const paint = (color) => new THREE.MeshStandardMaterial({ color });
  const corners = (out) => out.children.reduce((n, m) => n + m.geometry.attributes.position.count, 0);

  it('gleich aussehende Materialien aus Untergruppen werden ein Mesh, am richtigen Ort', () => {
    const g = new THREE.Group();
    const sub = new THREE.Group();
    sub.position.x = 100;
    sub.add(box(paint(0xff0000), 5));
    g.add(box(paint(0xff0000), 0), sub, box(paint(0x0000ff), 0));
    const out = mergeByMaterial(g);
    expect(out.children).toHaveLength(2);
    expect(corners(out)).toBe(3 * 36);
    out.children[0].geometry.computeBoundingBox();
    expect(out.children[0].geometry.boundingBox.max.x).toBeCloseTo(105.5, 4);
  });

  it('Mesh mit Materialliste wird je Material aufgeteilt, keine Flaeche geht verloren', () => {
    const [a, b] = [paint(0xff0000), paint(0x00ff00)];
    const g = new THREE.Group();
    g.add(box([a, a, b, b, a, a], 0));
    const out = mergeByMaterial(g);
    expect(out.children.map((m) => m.geometry.attributes.position.count)).toEqual([4 * 6, 2 * 6]);
  });

  it('wer Schatten empfaengt, bleibt von den anderen getrennt', () => {
    const g = new THREE.Group();
    const slab = box(paint(0xff0000), 0);
    slab.receiveShadow = true;
    g.add(slab, box(paint(0xff0000), 3));
    expect(mergeByMaterial(g).children.map((m) => m.receiveShadow)).toEqual([true, false]);
  });
});
