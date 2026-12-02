// Wahrzeichen von Hand: ersetzen die Klotz-Bloecke aus NYC Open Data, Ziel liegt auf der obersten Stufe.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint } from '../src/world/city.js';
import { createGoals } from '../src/game/goals.js';
import { top } from '../src/player/movement.js';

describe('Chrysler Building', () => {
  const parts = buildings.filter((b) => b.id.startsWith('chrysler-'));

  it('Stufen statt Klotz: alte Bloecke weg, nach oben schmaler, bis 282 m', () => {
    expect(buildings.some((b) => b.id.startsWith('nyc1036156'))).toBe(false);
    expect(parts.length).toBe(8);
    for (let i = 1; i < parts.length; i++) {
      expect(parts[i].base).toBe(top(parts[i - 1]));
      expect(parts[i].width).toBeLessThan(parts[i - 1].width);
    }
    expect(top(parts.at(-1))).toBe(282);
  });

  it('Ziel liegt auf der obersten Stufe', () => {
    const goal = createGoals(buildings, startPoint()).find((g) => g.name === 'Chrysler Building');
    expect(goal.y).toBe(282);
  });
});

describe('Empire State Building', () => {
  const parts = buildings.filter((b) => b.id.startsWith('osm34633854-'));

  it('Kalkstein statt Backstein: Baujahr und Nutzung gesetzt', () => {
    expect(parts.every((p) => p.year === 1931 && p.use === 'office')).toBe(true);
  });

  it('Antennen-Quader werden ersetzt gezeichnet, der Start bleibt auf der Spitze', async () => {
    const { esbAntennaIds } = await import('../src/world/landmarks.js');
    const ids = esbAntennaIds(parts);
    expect(ids.length).toBe(13);
    expect(startPoint().y).toBeCloseTo(443.2, 1);
  });
});

describe('One World Trade Center', () => {
  const parts = buildings.filter((b) => b.id.startsWith('one-wtc-'));

  it('ersetzt den Quader, bleibt in der gezeichneten Form (|x| + |z| hoechstens 62 - 31 * Anteil der Hoehe)', () => {
    expect(buildings.some((b) => b.id.startsWith('nyc1088469'))).toBe(false);
    for (const p of parts.filter((q) => q.base >= 57 && q.base < 417)) {
      const f = (top(p) - 57) / 360; // oberes Ende der Stufe, dort ist die Form am schmalsten
      expect(p.width / 2 + p.depth / 2).toBeLessThanOrEqual(62 - 31 * f + 0.1);
    }
    expect(Math.max(...parts.map(top))).toBeCloseTo(429.3, 1);
  });
});

describe('Freiheitsstatue', () => {
  it('ersetzt die NYC-Bloecke, Sockel und Figur sind Physik ohne Fenster bis 80 m', () => {
    expect(buildings.some((b) => b.id.startsWith('nyc1000002'))).toBe(false);
    const parts = buildings.filter((b) => b.id.startsWith('liberty-'));
    expect(parts.every((p) => p.use === 'monument')).toBe(true);
    expect(Math.max(...parts.map(top))).toBe(80);
  });

  it('Sternfort fuer die Physik: Punkte in den Zacken fest, zwischen den Zacken frei (Task 49)', () => {
    const parts = buildings.filter((b) => b.id.startsWith('liberty-'));
    const c = parts.find((p) => p.id === 'liberty-2');
    const solid = (x, z) => parts.some((b) => Math.abs(x - b.x) <= b.width / 2 && Math.abs(z - b.z) <= b.depth / 2 && 3 < top(b));
    for (let k = 0; k < 11; k++) {
      const tip = (2 * k * Math.PI) / 11; // Zacken (wie star() in landmarks.js; Form-y zeigt nach -z)
      const gap = tip + Math.PI / 11; // Einbuchtung dazwischen
      expect(solid(c.x + Math.cos(tip) * 20, c.z - Math.sin(tip) * 20), `Zacke ${k}`).toBe(true);
      expect(solid(c.x + Math.cos(gap) * 26, c.z - Math.sin(gap) * 26), `Einbuchtung ${k}`).toBe(false); // Raster 3 m: nahe an den Kanten ungenau
    }
  });
});

describe('Flatiron Building', () => {
  it('Physik bleibt bei den treppenfoermigen NYC-Quadern, schmal im Norden, breit im Sueden', async () => {
    const { FLATIRON } = await import('../src/world/landmarks.js');
    const parts = buildings.filter((b) => b.id.startsWith(`${FLATIRON}-`)).sort((a, b) => a.z - b.z);
    expect(parts.length).toBe(7);
    expect(parts[0].width).toBeLessThan(parts.at(-1).width);
  });
});

describe('ESB-Leuchtband ohne Flackern (Task 51)', () => {
  it('keine Ober- oder Unterseite einer Leuchthuelle liegt auf einer Dachflaeche oder einer anderen Huelle', async () => {
    const { createEsbTop } = await import('../src/world/landmarks.js');
    const parts = buildings.filter((b) => b.id.startsWith('osm34633854-'));
    const glow = createEsbTop(parts).children.filter((m) => m.material?.polygonOffset); // nur die Leuchthuellen
    expect(glow.length).toBeGreaterThan(1);
    const levels = [];
    for (const m of glow) {
      m.geometry.computeBoundingBox();
      levels.push(m.position.y + m.geometry.boundingBox.min.y, m.position.y + m.geometry.boundingBox.max.y);
    }
    const roofs = parts.map((p) => (p.base ?? 0) + p.height);
    for (const [i, y] of levels.entries()) {
      for (const r of roofs) expect(Math.abs(y - r), `Huelle ${y} auf Dach ${r}`).toBeGreaterThan(0.02);
      for (const [j, z] of levels.entries()) if (i !== j) expect(Math.abs(y - z), `${y} und ${z}`).toBeGreaterThan(0.02);
    }
  });
});
