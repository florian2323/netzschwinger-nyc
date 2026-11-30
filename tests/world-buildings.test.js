import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import buildings from './fixtures/simple-city.json';
import { createBuildings } from '../src/world/buildings.js';

describe('createBuildings', () => {
  const mesh = createBuildings(buildings);

  it('erzeugt je Gebaeude eine Instanz', () => {
    expect(mesh.count).toBe(buildings.length);
  });

  it('setzt Grundflaeche und Hoehe aus den Daten', () => {
    const matrix = new THREE.Matrix4();
    buildings.forEach((b, i) => {
      mesh.getMatrixAt(i, matrix);
      const box = new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)).applyMatrix4(matrix);
      expect(box.min.y).toBeCloseTo(b.base ?? 0);
      expect(box.max.y).toBeCloseTo((b.base ?? 0) + b.height);
      expect((box.min.x + box.max.x) / 2).toBeCloseTo(b.x);
      expect((box.min.z + box.max.z) / 2).toBeCloseTo(b.z);
      expect(box.max.x - box.min.x).toBeCloseTo(b.width);
      expect(box.max.z - box.min.z).toBeCloseTo(b.depth);
    });
  });

  it('Huelle umfasst die ganze Stadt', () => {
    const far = buildings.reduce((m, b) => Math.max(m, Math.hypot(b.x, b.z)), 0);
    expect(mesh.boundingSphere.radius + mesh.boundingSphere.center.length()).toBeGreaterThan(far);
  });
});
