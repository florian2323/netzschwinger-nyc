import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import buildings from './fixtures/simple-city.json';
import { createBuildings } from '../src/world/buildings.js';

describe('createBuildings', () => {
  const group = createBuildings(buildings);

  it('erzeugt je Gebaeude einen Quader', () => {
    expect(group.children.map((m) => m.name)).toEqual(buildings.map((b) => b.id));
  });

  it('setzt Grundflaeche und Hoehe aus den Daten', () => {
    for (const b of buildings) {
      const box = new THREE.Box3().setFromObject(group.getObjectByName(b.id));
      expect(box.min.y).toBeCloseTo(b.base ?? 0);
      expect(box.max.y).toBeCloseTo((b.base ?? 0) + b.height);
      expect((box.min.x + box.max.x) / 2).toBeCloseTo(b.x);
      expect((box.min.z + box.max.z) / 2).toBeCloseTo(b.z);
      expect(box.max.x - box.min.x).toBeCloseTo(b.width);
      expect(box.max.z - box.min.z).toBeCloseTo(b.depth);
    }
  });
});
