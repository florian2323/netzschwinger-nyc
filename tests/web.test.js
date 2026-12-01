import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { findAnchor, autoPole, pivot, WALL_OFFSET } from '../src/player/web.js';

const norm = (x, y, z) => { const l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l }; };
const NORTH = norm(0, 0, -1);

describe('findAnchor', () => {
  it('trifft eine Fassade: m12 beginnt bei z = -55', () => {
    const hit = findAnchor({ x: 0, y: 150, z: -40 }, NORTH, buildings);
    expect(hit.z).toBeCloseTo(-55, 6);
    expect(hit.distance).toBeCloseTo(15, 6);
  });

  it('verdecktes Ziel: das naechste Gebaeude gewinnt (esb-3 vor m12)', () => {
    const hit = findAnchor({ x: 0, y: 150, z: 40 }, NORTH, buildings);
    expect(hit.z).toBeCloseTo(20, 6);
  });

  it('trifft ein Dach von oben', () => {
    const hit = findAnchor({ x: 0, y: 300, z: -80 }, norm(0, -1, 0), buildings);
    expect(hit.y).toBeCloseTo(200, 6);
  });

  it('Blick in den Himmel: kein Treffer', () => {
    expect(findAnchor({ x: 0, y: 382.8, z: 0 }, norm(1, 0.2, 1), buildings)).toBeNull();
  });

  it('Ziel zu weit: kein Treffer', () => {
    expect(findAnchor({ x: 0, y: 150, z: -40 }, NORTH, buildings, 10)).toBeNull();
  });

  it('Start im Gebaeude zaehlt dieses nicht als Treffer', () => {
    const hit = findAnchor({ x: 0, y: 150, z: 0 }, NORTH, buildings); // in esb-3
    expect(hit.z).toBeCloseTo(-55, 6);
  });
});

describe('Masten und Drehpunkt', () => {
  const POLE = { x: 0, y: 150, z: -30 }; // zwischen esb-3 und m12
  const eye = { x: 0, y: 150, z: 100 };

  it('ungenau gezielt: der Faden rastet am Mast ein', () => {
    const pole = { x: 3, y: 150, z: -40 }; // zwischen esb und m12, im Freien
    const o = { x: 0, y: 150, z: -10 };
    const dir = norm(pole.x - o.x, 2, pole.z - o.z); // knapp daneben
    const hit = findAnchor(o, dir, buildings, 300, [pole]);
    expect(hit.pole).toBe(true);
    expect(hit.x).toBe(3);
  });

  it('weit daneben: kein Einrasten, normaler Treffer', () => {
    const hit = findAnchor({ x: 0, y: 150, z: -40 }, NORTH, buildings, 300, [{ x: 30, y: 150, z: -50 }]);
    expect(hit.pole).toBe(false);
  });

  it('Mast hinter einem Gebaeude zaehlt nicht', () => {
    const hit = findAnchor(eye, NORTH, buildings, 300, [POLE]); // esb-3 steht dazwischen
    expect(hit.pole).toBe(false);
    expect(hit.z).toBeCloseTo(20, 6);
  });

  it('Wandtreffer: Drehpunkt liegt WALL_OFFSET vor der Wand, Dach und Mast bleiben', () => {
    const wall = findAnchor({ x: 0, y: 150, z: -40 }, NORTH, buildings);
    expect(wall.normal).toEqual({ x: 0, y: 0, z: 1 });
    expect(pivot(wall).z).toBeCloseTo(-55 + WALL_OFFSET, 6);
    const roof = findAnchor({ x: 0, y: 300, z: -80 }, norm(0, -1, 0), buildings);
    expect(pivot(roof)).toEqual({ x: roof.x, y: roof.y, z: roof.z });
  });
});

describe('Automatischer Anker', () => {
  // Zwischen esb-3 (Nordseite z = -20) und m12 (Suedseite z = -55) ist frei; Blick nach Osten (+x)
  const eye = { x: -20, y: 100, z: -37 };
  const EAST = norm(1, 0, 0);

  it('genau anvisiert gewinnt, auch wenn ein anderer hoeher haengt', () => {
    const near = { x: 0, y: 110, z: -37, dx: 0, dz: 1 };
    const high = { x: 60, y: 140, z: -40, dx: 0, dz: 1 }; // im Kegel, hoeher und weiter weg
    expect(autoPole(eye, norm(20, 10, 0), buildings, [near, high]).target).toBe(near);
  });

  it('nichts genau anvisiert: der naehere Mast schlaegt den weit entfernten', () => {
    const near = { x: 10, y: 118, z: -40, dx: 0, dz: 1 }; // 35 m, 31 Grad
    const far = { x: 100, y: 160, z: -40, dx: 0, dz: 1 }; // 134 m, 27 Grad: frueher gewaehlt
    expect(autoPole(eye, EAST, buildings, [near, far]).target).toBe(near);
  });

  it('weiter als AUTO_MAX_DISTANCE: kein automatischer Anker', () => {
    expect(autoPole(eye, EAST, buildings, [{ x: 160, y: 140, z: -37, dx: 0, dz: 1 }])).toBeNull();
  });

  it('ignoriert Masten hinter einem, unter einem oder zu weit seitlich', () => {
    const behind = { x: -40, y: 130, z: -37 };
    const below = { x: 10, y: 90, z: -37 };
    const side = { x: -15, y: 130, z: -37 }; // fast senkrecht ueber einem: ausserhalb von 35 Grad
    expect(autoPole(eye, EAST, buildings, [behind, below, side])).toBeNull();
  });

  it('verdeckter Mast zaehlt nicht', () => {
    const hidden = { x: 0, y: 130, z: -90 }; // in m12 dahinter
    expect(autoPole({ x: 0, y: 120, z: -40 }, norm(0, 0.3, -1), buildings, [hidden])).toBeNull();
  });

  it('findAnchor mit auto: Mast vor Wand, ohne passenden Mast normaler Treffer', () => {
    const high = { x: 30, y: 125, z: -40, dx: 0, dz: 1 }; // 27 Grad ueber dem Blick
    expect(findAnchor(eye, EAST, buildings, 300, [high], true).pole).toBe(true);
    expect(findAnchor({ x: 0, y: 150, z: -40 }, NORTH, buildings, 300, [], true).z).toBeCloseTo(-55, 6);
  });
});
