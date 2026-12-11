import * as THREE from 'three';
// Brueckendetails: Brooklyn-Tuerme werden ersetzt (alte Quader unsichtbar), Lichter nur abends.
import { describe, it, expect } from 'vitest';
import { Box3, Vector3 } from 'three';
import { bridges, buildings } from '../src/world/city.js';
import { createBridgeDetails, queensboroTowers, towerBlocks } from '../src/world/bridge-details.js';

const supports = buildings.filter((b) => b.use === 'bridge');
const brooklyn = bridges.find((b) => b.name === 'Brooklyn Bridge');

describe('Brueckendetails', () => {
  it('beide Brooklyn-Tuerme: ihre Quader werden versteckt, die anderer Bruecken nicht', () => {
    const { hidden } = createBridgeDetails(bridges, supports, false);
    const own = brooklyn.towers.flatMap((t) => towerBlocks(supports, t).map((b) => b.id));
    expect(own.length).toBeGreaterThan(10);
    expect(new Set(hidden)).toEqual(new Set(own));
  });

  it('Queensboro: die vier Tuerme aus den Daten tragen das Fachwerk', () => {
    const queensboro = bridges.find((b) => b.cantilever);
    expect(queensboroTowers(queensboro, supports).map((t) => t.x).sort((a, b) => a - b)).toEqual([1392, 1753, 1943.5, 2244]);
  });

  it('Williamsburg: Fachwerk an beiden Tuermen steht hoechstens 2,5 m ueber die festen Quader hinaus', () => {
    const williamsburg = bridges.find((b) => b.name === 'Williamsburg Bridge');
    const { group } = createBridgeDetails([williamsburg], supports, false);
    const steel = group.children.filter((c) => c.material?.color.getHex() === 0xa63c24);
    for (const tower of williamsburg.towers) {
      const blocks = towerBlocks(supports, tower);
      const own = steel.filter((m) => Math.abs(m.position.x - tower.x) < 30);
      expect(own.length).toBeGreaterThan(100);
      for (const mesh of own) {
        mesh.updateMatrixWorld();
        const box = new Box3().setFromObject(mesh);
        const fits = blocks.some((b) => box.min.x >= b.x - b.width / 2 - 2.5 && box.max.x <= b.x + b.width / 2 + 2.5
          && box.min.z >= b.z - b.depth / 2 - 2.5 && box.max.z <= b.z + b.depth / 2 + 2.5 && box.max.y <= b.height + 3);
        expect(fits).toBe(true);
      }
    }
  });

  it('Manhattan Bridge: Stahltuerme decken die festen Quader und stehen hoechstens 5 m davon ab, Kugeln obenauf', () => {
    const manhattan = bridges.find((b) => b.name === 'Manhattan Bridge');
    const { group } = createBridgeDetails([manhattan], supports, false);
    const parts = group.children.filter((c) => [0x0e1c2c, 0x5b93c4].includes(c.material?.color.getHex()));
    const balls = parts.filter((m) => m.geometry.type === 'SphereGeometry');
    expect(balls.length).toBe(8);
    for (const tower of manhattan.towers) {
      const blocks = towerBlocks(supports, tower);
      const slab = parts.find((m) => m.material.color.getHex() === 0x0e1c2c && Math.hypot(m.position.x - tower.x, m.position.z - tower.z) < 1);
      slab.updateMatrixWorld();
      const { width, depth } = slab.geometry.parameters;
      for (const b of blocks) { // jede Ecke jedes festen Quaders liegt in der Scheibe: keine unsichtbare Wand
        for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          const p = slab.worldToLocal(new Vector3(b.x + (dx * b.width) / 2, slab.position.y, b.z + (dz * b.depth) / 2));
          expect(Math.abs(p.x)).toBeLessThanOrEqual(width / 2);
          expect(Math.abs(p.z)).toBeLessThanOrEqual(depth / 2);
        }
      }
      // Gegenrichtung: von den Aussenflaechen der Scheibe ist es nie weit bis zu einem festen Quader
      for (let u = -width / 2; u <= width / 2; u += 1) {
        for (const t of [-depth / 2, depth / 2]) {
          const p = slab.localToWorld(new Vector3(u, 0, t));
          const gap = Math.min(...blocks.map((b) => Math.hypot(Math.max(0, Math.abs(p.x - b.x) - b.width / 2), Math.max(0, Math.abs(p.z - b.z) - b.depth / 2))));
          expect(gap).toBeLessThanOrEqual(5);
        }
      }
    }
  });

  it('George Washington Bridge: graues Gitter, kein Teil ragt mehr als 5 m ueber die festen Quader, keine Kugeln', () => {
    const gw = bridges.find((b) => b.name === 'George Washington Bridge');
    const { group } = createBridgeDetails([gw], supports, false);
    const parts = group.children.filter((c) => [0x14181c, 0x9aa4ad].includes(c.material?.color.getHex()));
    expect(parts.filter((m) => m.geometry.type === 'SphereGeometry').length).toBe(0);
    for (const tower of gw.towers) {
      const own = parts.filter((m) => Math.hypot(m.position.x - tower.x, m.position.z - tower.z) < 45);
      expect(own.length).toBeGreaterThan(150);
      const blocks = towerBlocks(supports, tower);
      for (const m of own) {
        m.updateMatrixWorld();
        const box = new Box3().setFromObject(m);
        expect(box.max.y).toBeLessThanOrEqual(tower.top + 1);
        const c = box.getCenter(new Vector3());
        const gap = Math.min(...blocks.map((b) => Math.hypot(Math.max(0, Math.abs(c.x - b.x) - b.width / 2), Math.max(0, Math.abs(c.z - b.z) - b.depth / 2))));
        expect(gap).toBeLessThanOrEqual(8);
      }
    }
  });

  it('Lichter an den Seilen nur abends', () => {
    const count = (g) => g.children.filter((c) => c.isInstancedMesh).length;
    expect(count(createBridgeDetails(bridges, supports, false).group)).toBe(0);
    expect(count(createBridgeDetails(bridges, supports, true).group)).toBe(1);
  });
});

describe('Brooklyn-Boegen fuer die Physik', async () => {
  const { axisOf, arches, archHalfWidth, extent } = await import('../src/world/tower-shape.js');
  const inBox = (p) => buildings.some((b) => Math.abs(p.x - b.x) <= b.width / 2 && Math.abs(p.z - b.z) <= b.depth / 2
    && p.y >= (b.base ?? 0) && p.y <= (b.base ?? 0) + b.height);

  it('Mitte jedes Bogens ist frei, Pfeiler und Riegel sind fest; keine alten OSM-Quader mehr im Turm', () => {
    const { ax, az } = axisOf(brooklyn);
    for (const tower of brooklyn.towers) {
      const own = supports.filter((s) => Math.hypot(s.x - tower.x, s.z - tower.z) < 30);
      expect(own.every((b) => b.id.startsWith('brooklyn-tower'))).toBe(true);
      const width = extent(own, tower, { ax, az }).cross - 1; // Stuecke stehen etwas ueber
      const a = arches(width, tower.top, brooklyn.deck[1].y);
      const at = (u, y) => ({ x: tower.x - az * u, y, z: tower.z + ax * u });
      const mid = (a.bottom + a.spring) / 2;
      for (const c of a.centers) expect(inBox(at(c, mid)), `Bogen bei u ${c.toFixed(1)}`).toBe(false);
      expect(inBox(at(0, mid))).toBe(true); // mittlerer Pfeiler
      expect(inBox(at(0, tower.top - 2))).toBe(true); // Riegel oben
      expect(inBox(at(0, 5))).toBe(true); // Sockel
    }
  });

  it('Bogenoeffnung laeuft oben spitz zu, Zeichnung und Quader stimmen ueberein', () => {
    const { ax, az } = axisOf(brooklyn);
    const group = createBridgeDetails(bridges, supports, false).group;
    group.updateMatrixWorld(true);
    for (const tower of brooklyn.towers) {
      const own = supports.filter((s) => Math.hypot(s.x - tower.x, s.z - tower.z) < 30);
      const a = arches(extent(own, tower, { ax, az }).cross - 1, tower.top, brooklyn.deck[1].y);
      const h = a.top - a.spring;
      const widths = [0, 0.25, 0.5, 0.75, 0.95].map((f) => archHalfWidth(a, a.spring + f * h));
      widths.slice(1).forEach((v, i) => expect(v).toBeLessThan(widths[i]));
      // Spitze statt Kuppe: auf dem letzten Zehntel faellt die Seite noch deutlich schraeg ab (flacher Bogen: rund 17 Grad)
      expect(Math.atan2(0.1 * h, archHalfWidth(a, a.top - 0.1 * h))).toBeGreaterThan(Math.PI / 6);
      const mesh = group.children.find((m) => m.geometry?.type === 'ExtrudeGeometry'
        && Math.hypot(m.position.x - tower.x, m.position.z - tower.z) < 1);
      const dir = new THREE.Vector3(ax, 0, az);
      const drawn = (p) => new THREE.Raycaster(new THREE.Vector3(p.x, p.y, p.z).addScaledVector(dir, -60), dir, 0, 120)
        .intersectObject(mesh).length > 0;
      const at = (u, y) => ({ x: tower.x - az * u, y, z: tower.z + ax * u });
      for (const c of a.centers) for (const side of [-1, 1]) {
        const y = a.spring + 0.7 * h; // Mitte der vierten Stufe
        const half = archHalfWidth(a, y);
        // 1,5 m Spielraum: die achsparallelen Quader stehen an der schraegen Bruecke etwas ueber
        for (const [u, solid] of [[c + side * Math.max(0, half - 1.5), false], [c + side * (half + 0.8), true]]) {
          expect(inBox(at(u, y)), `Quader bei u ${u.toFixed(1)}`).toBe(solid);
          expect(drawn(at(u, y)), `Zeichnung bei u ${u.toFixed(1)}`).toBe(solid);
        }
      }
    }
  });

  it('jeder Turm hat Masten, ihre Spitzen stecken in keinem Quader', async () => {
    const { towerPoles } = await import('../src/world/city.js');
    for (const tower of brooklyn.towers) {
      const own = towerPoles.filter((p) => Math.hypot(p.x - tower.x, p.z - tower.z) < 40);
      expect(own.length).toBeGreaterThanOrEqual(10);
      expect(own.some((p) => inBox(p))).toBe(false);
    }
  });
});
