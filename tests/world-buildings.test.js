import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import buildings from './fixtures/simple-city.json';
import { createBuildings, updateDetail, detailDistance, CHUNK } from '../src/world/buildings.js';

describe('createBuildings', () => {
  const city = createBuildings(buildings);
  const meshes = city.children;

  it('erzeugt je Gebaeude genau eine Instanz', () => {
    expect(meshes.reduce((n, m) => n + m.count, 0)).toBe(buildings.length);
    expect(new Set(meshes.flatMap((m) => m.userData.indices)).size).toBe(buildings.length);
  });

  it('teilt die Stadt in Stuecke', () => {
    expect(meshes.length).toBeGreaterThan(1);
    for (const m of meshes) {
      const cells = new Set(m.userData.indices.map((i) => `${Math.floor(buildings[i].x / CHUNK)}_${Math.floor(buildings[i].z / CHUNK)}`));
      expect(cells.size).toBe(1);
    }
  });

  it('setzt Grundflaeche und Hoehe aus den Daten', () => {
    const matrix = new THREE.Matrix4();
    for (const mesh of meshes) {
      mesh.userData.indices.forEach((i, n) => {
        const b = buildings[i];
        mesh.getMatrixAt(n, matrix);
        const box = new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)).applyMatrix4(matrix);
        expect(box.min.y).toBeCloseTo(b.base ?? 0);
        expect(box.max.y).toBeCloseTo((b.base ?? 0) + b.height);
        expect((box.min.x + box.max.x) / 2).toBeCloseTo(b.x);
        expect((box.min.z + box.max.z) / 2).toBeCloseTo(b.z);
        expect(box.max.x - box.min.x).toBeCloseTo(b.width);
        expect(box.max.z - box.min.z).toBeCloseTo(b.depth);
      });
    }
  });

  it('Huelle jedes Stuecks umfasst seine Gebaeude', () => {
    for (const mesh of meshes) {
      for (const i of mesh.userData.indices) {
        const b = buildings[i];
        expect(mesh.boundingSphere.containsPoint(new THREE.Vector3(b.x, (b.base ?? 0) + b.height / 2, b.z))).toBe(true);
      }
    }
  });
});

describe('updateDetail', () => {
  const city = createBuildings(buildings);
  const { near, far } = city.children[0].userData; // ohne materialsAt teilen sich alle Stuecke ein Paar

  it('nahe Stuecke voll, ferne einfach', () => {
    const at = new THREE.Vector3(0, 2, 0);
    updateDetail(city, at, 100);
    for (const m of city.children) {
      const d = m.boundingBox.distanceToPoint(at);
      expect(m.material).toBe(d > 100 ? far : near);
    }
    expect(city.children.some((m) => m.material === far)).toBe(true);
    expect(city.children.some((m) => m.material === near)).toBe(true);
  });

  it('materialsAt: jedes Stueck bekommt das Paar fuer seine Lage', () => {
    const seen = [];
    const own = createBuildings(buildings, (x, z) => { const m = { near: { x, z }, far: { x, z } }; seen.push(m); return m; });
    expect(seen.length).toBe(own.children.length);
    for (const m of own.children) {
      const { x, z } = m.userData.near;
      for (const i of m.userData.indices) {
        expect(Math.abs(buildings[i].x - x)).toBeLessThanOrEqual(CHUNK / 2);
        expect(Math.abs(buildings[i].z - z)).toBeLessThanOrEqual(CHUNK / 2);
      }
    }
  });

  it('ohne Grenze alles voll', () => {
    updateDetail(city, new THREE.Vector3(), Infinity);
    expect(city.children.every((m) => m.material === near)).toBe(true);
  });

  it('Umschalten erst, wenn eine Fensterachse unter 2 Pixel schrumpft', () => {
    const pixelAngle = (2 * Math.tan(Math.PI / 6)) / 1080; // 60 Grad Sichtfeld, 1080 Pixel hoch
    const d = detailDistance(pixelAngle);
    expect(3.2 / (d * pixelAngle)).toBeLessThan(2); // Fensterachse in Pixeln
    expect(d).toBeGreaterThan(1000);
  });
});
