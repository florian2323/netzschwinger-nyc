// Wahrzeichen von Hand: ersetzen die Klotz-Bloecke aus NYC Open Data, Ziel liegt auf der obersten Stufe.
import { describe, it, expect, vi } from 'vitest';
import { buildings, startPoint } from '../src/world/city.js';
import { createGoals } from '../src/game/goals.js';
import * as THREE from 'three';
import { top } from '../src/player/movement.js';
import { HUDSON_YARDS, UNO, UN_ASSEMBLY, createUnAssembly, ROCKEFELLER, DAILY_NEWS, MET_LIFE, NY_LIFE, BOA, NEW_YORKER, createNewYorker, createHudsonYards, createUno, createRockefeller, createDailyNews, createMetLife, createNyLife, createBankOfAmerica, SPIRAL, createSpiral, MSG, createMsg, createChryslerCrown } from '../src/world/landmarks.js';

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

  it('Krone: je Seite und Stufe ein Faecher einzelner dunkler Dreiecksfenster', () => {
    const fans = createChryslerCrown(parts).children.filter((m) => m.material.color.getHex() === 0x20242c);
    const tiers = parts.filter((p) => p.base >= 242).length;
    expect(fans.length).toBe(4 * tiers);
    for (const f of fans) {
      const { shapes } = f.geometry.parameters;
      expect(shapes.length).toBeGreaterThanOrEqual(5);
      expect(shapes.every((s) => s.getPoints().length === 3)).toBe(true);
    }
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

describe('Freiheitsstatue Details (Task 180)', () => {
  it('Krone mit sieben Strahlen, Fackel mit Umgang und Tafel; nichts ragt ueber 100 m', async () => {
    const { createLiberty } = await import('../src/world/landmarks.js');
    const parts = buildings.filter((b) => b.id.startsWith('liberty-'));
    const g = createLiberty(parts);
    const count = (type, pred = () => true) => g.children.filter((m) => m.geometry.type === type && pred(m)).length;
    expect(count('ConeGeometry', (m) => m.geometry.parameters.height === 6.5)).toBe(7); // Kronenstrahlen
    expect(count('CylinderGeometry', (m) => m.geometry.parameters.radiusTop === 2.2)).toBe(1); // Umgang der Fackel
    expect(count('BoxGeometry')).toBeGreaterThanOrEqual(2); // Tafel mit Schriftflaeche
    for (const m of g.children) {
      m.geometry.computeBoundingBox();
      expect(m.geometry.boundingBox.clone().translate(m.position).max.y).toBeLessThan(100);
    }
  });
});

describe('Freiheitsstatue Gewand (Task 224)', () => {
  it('eine Flaeche mit mehreren ungleich breiten Falten, hoechstens 5,5 m weit, keine einzelnen Kegel', async () => {
    const { createLiberty } = await import('../src/world/landmarks.js');
    const g = createLiberty(buildings.filter((b) => b.id.startsWith('liberty-')));
    const robes = g.children.filter((m) => m.name === 'gewand');
    expect(robes.length).toBe(1);
    expect(g.children.filter((m) => m.geometry.type === 'ConeGeometry' && m.geometry.parameters.height > 7).length).toBe(0);
    const pos = robes[0].geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(Math.hypot(pos.getX(i), pos.getZ(i))).toBeLessThanOrEqual(5.5);
    // Ring auf halber Hoehe des Kleids: Rillen sind die oertlichen Minima des Radius
    const around = 120;
    const radius = (j) => Math.hypot(pos.getX(8 * around + (j % around)), pos.getZ(8 * around + (j % around)));
    const creases = [...Array(around).keys()].filter((j) => radius(j) < radius(j + around - 1) && radius(j) <= radius(j + 1));
    expect(creases.length).toBeGreaterThanOrEqual(7);
    const widths = creases.map((j, i) => (creases[(i + 1) % creases.length] - j + around) % around);
    expect(Math.max(...widths)).toBeGreaterThanOrEqual(1.5 * Math.min(...widths));
    // die dunkleren Rillen muessen das Zusammenfassen ueberleben, sonst wird das Gewand im Spiel schwarz
    const { mergeByMaterial } = await import('../src/world/merge.js');
    const merged = mergeByMaterial(g).children.filter((m) => m.material.vertexColors);
    expect(merged.length).toBe(1);
    expect(merged[0].geometry.attributes.color.count).toBe(merged[0].geometry.attributes.position.count);
  });
});

describe('Freiheitsstatue Sockel (Task 213)', () => {
  it('zwei Steinfarben, gegliedert in mehrere Breiten, bleibt im Quader liberty-2 (Huelle = Physik)', async () => {
    const { createLiberty } = await import('../src/world/landmarks.js');
    const parts = buildings.filter((b) => b.id.startsWith('liberty-'));
    const p = parts.find((b) => b.id === 'liberty-2');
    const meshes = createLiberty(parts).children.filter((m) => m.name === 'sockel');
    expect(new Set(meshes.map((m) => m.material.color.getHex())).size).toBe(2);
    const widths = new Set();
    for (const m of meshes) {
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const dx = Math.abs(pos.getX(i) - p.x);
        expect(Math.max(dx, Math.abs(pos.getZ(i) - p.z))).toBeLessThanOrEqual(p.width / 2 + 0.01);
        expect(pos.getY(i)).toBeGreaterThanOrEqual(p.base - 0.01);
        expect(pos.getY(i)).toBeLessThanOrEqual(top(p) + 0.01);
        widths.add(dx.toFixed(1));
      }
    }
    expect(widths.size).toBeGreaterThanOrEqual(6);
  });
});

describe('Flatiron Building', () => {
  it('Physik bleibt bei den treppenfoermigen NYC-Quadern, schmal im Norden, breit im Sueden', async () => {
    const { FLATIRON } = await import('../src/world/landmarks.js');
    const parts = buildings.filter((b) => b.id.startsWith(`${FLATIRON}-`)).sort((a, b) => a.z - b.z);
    expect(parts.length).toBe(7);
    expect(parts[0].width).toBeLessThan(parts.at(-1).width);
  });

  it('Sockel, Erker, Gesims und runde Spitze (Task 179, 214): hoechstens 0,5 m ueber die Quader hinaus, nur das Hauptgesims weiter', async () => {
    const { FLATIRON, createFlatiron } = await import('../src/world/landmarks.js');
    const parts = buildings.filter((b) => b.id.startsWith(`${FLATIRON}-`));
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillStyle: '' }) }) }); // Fenstertextur braucht ein Canvas
    const g = createFlatiron(parts);
    vi.unstubAllGlobals();
    expect(g.children.filter((m) => m.geometry.type === 'CylinderGeometry').length).toBeGreaterThanOrEqual(6);
    const x0 = Math.min(...parts.map((p) => p.x - p.width / 2));
    const x1 = Math.max(...parts.map((p) => p.x + p.width / 2));
    const z0 = Math.min(...parts.map((p) => p.z - p.depth / 2));
    const z1 = Math.max(...parts.map((p) => p.z + p.depth / 2));
    const height = Math.max(...parts.map((p) => p.height));
    let widest = 0;
    for (const m of g.children) {
      m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox.clone().translate(m.position);
      const out = Math.max(x0 - b.min.x, b.max.x - x1, z0 - b.min.z, b.max.z - z1);
      // Das Hauptgesims (oberste 6 m) darf bis 2,5 m auskragen: am Original ist genau diese Platte weit vorstehend,
      // sie liegt ganz oben, wo der Keil nur Dachkante ist.
      expect(out, `ab ${b.min.y} m`).toBeLessThanOrEqual(b.min.y > height - 6 ? 2.5 : 0.5);
      widest = Math.max(widest, out);
    }
    expect(widest).toBeGreaterThanOrEqual(2);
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

describe('ESB-Krone (Task 209)', () => {
  it('Pfeiler, Absaetze und Bruestung stehen hoechstens 0,5 m ueber die Quader hinaus', async () => {
    const { createEsbTop } = await import('../src/world/landmarks.js');
    const parts = buildings.filter((b) => b.id.startsWith('osm34633854-'));
    const meshes = createEsbTop(parts).children.filter((m) => m.geometry.type === 'BoxGeometry');
    expect(meshes.length).toBeGreaterThan(40);
    for (const m of meshes) {
      const b = new THREE.Box3().setFromObject(m);
      const covered = parts.some((p) => b.min.x >= p.x - p.width / 2 - 0.55 && b.max.x <= p.x + p.width / 2 + 0.55
        && b.min.z >= p.z - p.depth / 2 - 0.55 && b.max.z <= p.z + p.depth / 2 + 0.55 && b.max.y <= top(p) + 0.55);
      expect(covered, `Teil bei ${m.position.toArray()}`).toBe(true);
    }
  });
});

// Task 115: gezeichnete Huelle und Quader (Physik) decken sich: keine unsichtbare Wand, kein Glas ohne Quader
describe('Huelle und Quader decken sich (Hudson Yards, UNO, Rockefeller)', () => {
  const TOL = 0.5; // m: Gesimsbaender stehen 0,3 m vor
  const cases = [
    ['Hudson Yards', HUDSON_YARDS, createHudsonYards],
    ['UNO', UNO, createUno],
    ['UNO-Generalversammlung', UN_ASSEMBLY, createUnAssembly],
    ['Rockefeller', ROCKEFELLER, createRockefeller],
    ['Daily News', DAILY_NEWS, createDailyNews],
    ['Met Life Tower', MET_LIFE, createMetLife],
    ['New York Life', NY_LIFE, createNyLife],
    ['Bank of America Tower', BOA, createBankOfAmerica],
    ['New Yorker Hotel', NEW_YORKER, createNewYorker],
    ['The Spiral', SPIRAL, createSpiral],
  ];
  const inside = (p, x, y, z, tol) => Math.abs(x - p.x) <= p.width / 2 + tol && Math.abs(z - p.z) <= p.depth / 2 + tol && y >= (p.base ?? 0) - tol && y <= top(p) + tol;
  const isNyPyramid = (q) => { const n = Number(q.id.split('-').at(-1)); return n >= 102 && n <= 117; };
  const isMetRoof = (q) => { const n = Number(q.id.split('-').at(-1)); return n >= 100 && n <= 111; };
  const samples = (x0, x1, y0, y1, z0, z1) => {
    const pts = [];
    for (const fx of [0.02, 0.5, 0.98]) for (const fy of [0.02, 0.5, 0.98]) for (const fz of [0.02, 0.5, 0.98]) {
      pts.push([x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy, z0 + (z1 - z0) * fz]);
    }
    return pts;
  };
  for (const [name, id, create] of cases) {
    it(`${name}: jeder Quader liegt unter der Huelle, jede Huelle ueber den Quadern`, () => {
      const parts = buildings.filter((b) => b.id.startsWith(`${id}-`));
      const group = create(parts);
      const boxes = [];
      group.updateMatrixWorld(true);
      // die dreieckige Plattform von Hudson Yards ist kein Quader und hat unten ihre eigene, genauere Pruefung (Task 219)
      // ebenso die glatten Pyramiden von New York Life (Task 225) und Met Life (Task 226)
      group.traverse((m) => { if (m.isMesh && !m.userData.deck && !m.userData.smooth) boxes.push(new THREE.Box3().setFromObject(m)); });
      const hull = (x, y, z) => boxes.some((b) => x >= b.min.x - 1e-6 && x <= b.max.x + 1e-6 && y >= b.min.y - 1e-6 && y <= b.max.y + 1e-6 && z >= b.min.z - 1e-6 && z <= b.max.z + 1e-6);
      for (const p of parts.filter((q) => !(id === HUDSON_YARDS && q.id.includes('-e')) && !(id === NY_LIFE && isNyPyramid(q)) && !(id === MET_LIFE && isMetRoof(q)))) { // Quader ohne Huelle = unsichtbare Wand
        const roofed = id === UN_ASSEMBLY ? top(p) - 6 : top(p); // Dachmulde (Task 227), eigene Pruefung unten
        for (const [x, y, z] of samples(p.x - p.width / 2, p.x + p.width / 2, p.base ?? 0, roofed, p.z - p.depth / 2, p.z + p.depth / 2)) {
          expect(hull(x, y, z), `${p.id} bei ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
        }
      }
      for (const b of boxes.filter((q) => q.min.y < Math.max(...parts.map(top)))) { // Huelle ohne Quader = Glas zum Durchfliegen
        const yMax = Math.min(b.max.y, Math.max(...parts.map(top)));
        for (const [x, y, z] of samples(b.min.x, b.max.x, b.min.y, yMax, b.min.z, b.max.z)) {
          expect(parts.some((p) => inside(p, x, y, z, TOL)), `Huelle bei ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
        }
      }
    });
  }

  it('Hudson Yards: Plattform glattes Dreieck, Zeichnung und Scheiben hoechstens 0,5 m auseinander (Task 219)', () => {
    const deck = buildings.filter((b) => b.id.startsWith(`${HUDSON_YARDS}-e`));
    const group = createHudsonYards(buildings.filter((b) => b.id.startsWith(`${HUDSON_YARDS}-`)));
    group.updateMatrixWorld(true);
    const meshes = group.children.filter((m) => m.userData.deck);
    // Huelle ohne Quader: Punkte auf jeder gezeichneten Flaeche
    const corner = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const m of meshes) {
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        corner.forEach((v, k) => v.fromBufferAttribute(pos, i + k).applyMatrix4(m.matrixWorld));
        const [a, b, c] = corner;
        for (let u = 0; u <= 20; u++) for (let v = 0; u + v <= 20; v++) {
          const p = a.clone().multiplyScalar(u / 20).addScaledVector(b, v / 20).addScaledVector(c, 1 - (u + v) / 20);
          expect(deck.some((q) => inside(q, p.x, p.y, p.z, TOL)), `Huelle bei ${p.toArray().map((n) => n.toFixed(1))}`).toBe(true);
        }
      }
    }
    // Quader ohne Huelle: von oben und von unten trifft ein Strahl die Plattform (am Rand bis auf TOL)
    const ray = new THREE.Raycaster();
    for (const q of deck) for (const fx of [-1, -0.5, 0, 0.5, 1]) for (const fz of [-0.4, 0, 0.4]) {
      const [x, z] = [q.x + fx * (q.width / 2 - TOL), q.z + fz * q.depth];
      for (const [from, dir] of [[500, -1], [0, 1]]) {
        ray.set(new THREE.Vector3(x, from, z), new THREE.Vector3(0, dir, 0));
        const hit = ray.intersectObjects(meshes)[0];
        expect(hit, `${q.id} bei ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeDefined();
        expect(Math.abs(hit.point.y - (dir < 0 ? top(q) : q.base))).toBeLessThanOrEqual(TOL);
      }
    }
  });

  it('New York Life: Gold-Quader unveraendert, glatte Pyramide hoechstens 0,5 m neben ihrem Umriss (Task 225)', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${NY_LIFE}-`));
    const steps = parts.filter(isNyPyramid);
    expect(steps.map((p) => [p.width, p.depth, p.height])).toEqual(Array.from({ length: 16 }, (_, i) => [34 - i * 2, 34 - i * 2, 1.8]));
    const group = createNyLife(parts);
    group.updateMatrixWorld(true);
    const from = Math.min(...steps.map((p) => p.base));
    const to = Math.max(...steps.map(top));
    const ray = new THREE.Raycaster();
    // von allen vier Seiten: in jeder Stufe trifft ein waagerechter Strahl die schraege Flaeche nah an der Stufenkante
    for (const q of steps) for (const f of [0.05, 0.5, 0.95]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const y = q.base + q.height * f;
      ray.set(new THREE.Vector3(q.x + dx * 40, y, q.z + dz * 40), new THREE.Vector3(-dx, 0, -dz));
      const hit = ray.intersectObjects(group.children.filter((m) => m.userData.smooth))[0];
      expect(hit, `${q.id} in ${y.toFixed(1)} m`).toBeDefined();
      expect(Math.abs(40 - hit.distance - q.width / 2)).toBeLessThanOrEqual(0.5);
    }
    const box = new THREE.Box3().setFromObject(group.children.find((m) => m.userData.smooth)); // zuerst angelegt: die grosse Pyramide
    expect(box.min.y).toBeCloseTo(from, 3);
    expect(box.max.y).toBeCloseTo(to, 3);
    expect(box.max.x - box.min.x).toBeLessThanOrEqual(steps[0].width + 1.001);
  });

  it('Met Life: Dach-Quader unveraendert, Pyramide und Dachfenster in ihrem Umriss (Task 226)', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${MET_LIFE}-`));
    const steps = parts.filter(isMetRoof);
    expect(steps.map((p) => [p.width, p.depth, p.height])).toEqual(Array.from({ length: 12 }, (_, i) => [25 - i * 1.5, 21 - i * 1.35, 1.5]));
    const group = createMetLife(parts);
    group.updateMatrixWorld(true);
    const [roof, ...dormers] = group.children.filter((m) => m.userData.smooth); // zuerst angelegt: die Pyramide
    const ray = new THREE.Raycaster();
    for (const q of steps) for (const f of [0.05, 0.5, 0.95]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const y = q.base + q.height * f;
      ray.set(new THREE.Vector3(q.x + dx * 40, y, q.z + dz * 40), new THREE.Vector3(-dx, 0, -dz));
      const hit = ray.intersectObject(roof)[0];
      expect(hit, `${q.id} in ${y.toFixed(1)} m`).toBeDefined();
      expect(Math.abs(40 - hit.distance - (dx ? q.width : q.depth) / 2)).toBeLessThanOrEqual(0.5);
    }
    const box = new THREE.Box3().setFromObject(roof);
    expect(box.min.y).toBeCloseTo(Math.min(...steps.map((p) => p.base)), 3);
    expect(box.max.y).toBeCloseTo(Math.max(...steps.map(top)), 3);
    // Dachfenster: 5 je Seite, jede Ecke hoechstens 0,5 m ausserhalb der Dach-Quader
    expect(dormers.length).toBe(4 * 5 * 3);
    for (const mesh of dormers) {
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        expect(steps.some((p) => inside(p, v.x, v.y, v.z, 0.5)), `Dachfenster bei ${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}`).toBe(true);
      }
    }
  });

  it('UNO-Generalversammlung: Haus von 1952 noerdlich des Sekretariats, Dach als Mulde mit Kuppel bis zur Quader-Hoehe (Task 227)', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${UN_ASSEMBLY}-`));
    expect(parts[0].year).toBe(1952);
    const secretariat = buildings.find((b) => b.id === `${UNO}-1`);
    expect(Math.min(...parts.map((p) => p.z))).toBeLessThan(secretariat.z - secretariat.depth / 2);
    const group = createUnAssembly(parts);
    group.updateMatrixWorld(true);
    const dome = group.children.find((m) => m.userData.smooth);
    const box = new THREE.Box3().setFromObject(dome);
    expect(box.max.y).toBeCloseTo(21.6, 1);
    for (const x of [box.min.x, box.max.x]) expect(parts.some((p) => inside(p, x, box.min.y, (box.min.z + box.max.z) / 2, 0.5))).toBe(true);
    const ray = new THREE.Raycaster();
    const roofAt = (z) => {
      ray.set(new THREE.Vector3(1215, 100, z), new THREE.Vector3(0, -1, 0));
      return ray.intersectObjects(group.children)[0].point.y;
    };
    const [north, middle, south] = [roofAt(-982), roofAt(-913), roofAt(-845)];
    expect(north - middle).toBeGreaterThan(5);
    expect(south - middle).toBeGreaterThan(5);
  });

  it('UNO: der Schmuck sitzt auf dem Sekretariat von 1952, Marmor an den schmalen Stirnseiten (Task 220)', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${UNO}-`));
    const main = parts.reduce((a, b) => (b.width * b.depth > a.width * a.depth ? b : a));
    expect(main.year).toBe(1952);
    expect(main.depth).toBeGreaterThan(3 * main.width); // schmale Scheibe, lang entlang z
    const group = createUno(parts);
    const marble = group.children.filter((m) => m.material.color?.getHex() === 0xffffff);
    const ends = marble.map((m) => new THREE.Box3().setFromObject(m)).map((b) => (b.min.z + b.max.z) / 2);
    expect(ends.some((z) => z < main.z - main.depth / 2 + 7)).toBe(true);
    expect(ends.some((z) => z > main.z + main.depth / 2 - 7)).toBe(true);
    for (const z of ends) expect(Math.abs(z - main.z)).toBeGreaterThan(main.depth / 2 - 7);
  });

  it('New Yorker Hotel: mindestens drei Ruecksprung-Stufen unter dem Schriftband, Kanten und Pfeiler in eigenen Farben (Task 206)', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${NEW_YORKER}-`));
    const shaft = parts.filter((p) => top(p) <= 134.51).sort((a, b) => top(a) - top(b));
    expect(shaft.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < shaft.length; i++) {
      expect(shaft[i - 1].width - shaft[i].width).toBeGreaterThanOrEqual(6); // je Seite mindestens 3 m, sonst sieht man es nicht
      expect(shaft[i].base).toBeCloseTo(top(shaft[i - 1]), 5);
    }
    const colors = new Set();
    createNewYorker(parts).traverse((m) => { if (m.isMesh) for (const mat of [m.material].flat()) colors.add(mat.color.getHex()); });
    expect(colors.size).toBeGreaterThanOrEqual(4);
  });

  it('Bank of America: Glasschirme am Westende, zwei verschieden hohe Spitzen, Oberkante ohne Spruenge (Task 216)', () => {
    const screens = buildings.filter((b) => b.id.startsWith(`${BOA}-`) && b.screen);
    const peaks = [...new Set(screens.flatMap((p) => p.screen))].sort((a, b) => b - a);
    expect(peaks[0]).toBeGreaterThanOrEqual(25);
    expect(peaks).toContain(20);
    for (const p of screens) expect(p.x + p.width / 2).toBeLessThanOrEqual(-350); // Mitte und Osten frei: Anflug aufs Ziel
    for (const p of screens) expect(Math.abs(p.screen[1] - p.screen[0])).toBeLessThanOrEqual(2.51); // so hoch ist die unsichtbare Ecke hoechstens
  });

  it('Daily News: fuenf Dachhoehen, weisse Pfeiler vor rotbraunen Feldern, Relief an der Nordseite (Task 208)', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${DAILY_NEWS}-`));
    expect(new Set(parts.map(top)).size).toBeGreaterThanOrEqual(5);
    const north = Math.min(...parts.map((p) => p.z - p.depth / 2));
    const colors = new Set();
    let relief = 0;
    const group = createDailyNews(parts);
    group.updateMatrixWorld(true);
    group.traverse((m) => {
      if (!m.isMesh) return;
      colors.add(m.material.color.getHex());
      const box = new THREE.Box3().setFromObject(m);
      expect(box.min.z).toBeGreaterThanOrEqual(north - 0.5);
      if (m.material.color.getHex() === 0xcdb27c && box.max.y - box.min.y > 20) relief++;
    });
    expect(colors.size).toBeGreaterThanOrEqual(4);
    expect(relief).toBe(1);
  });

  it('Hudson Yards: schlank (Grundflaeche hoechstens 60 x 80 m) und das Dach faellt nach Westen ab', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${HUDSON_YARDS}-`));
    const xs = parts.map((p) => p.x).sort((a, b) => a - b);
    const west = parts.find((p) => p.x === xs[0]);
    const east = parts.find((p) => p.x === xs.at(-1));
    expect(Math.max(...parts.map((p) => p.x + p.width / 2)) - Math.min(...parts.map((p) => p.x - p.width / 2))).toBeLessThanOrEqual(60.01);
    expect(Math.max(...parts.map((p) => p.depth))).toBeLessThanOrEqual(80.01);
    expect(top(east) - top(west)).toBeGreaterThanOrEqual(35);
    expect(top(east)).toBeCloseTo(385.6, 1);
  });

  it('Hudson Yards: Plattform ragt als Dreieck mindestens 40 m aus der Nordwand (Task 146)', () => {
    const parts = buildings.filter((b) => b.id.startsWith(`${HUDSON_YARDS}-`));
    const deck = parts.filter((p) => p.id.includes('-e'));
    const wall = Math.min(...parts.filter((p) => p.id.includes('-s')).map((p) => p.z - p.depth / 2));
    expect(wall - Math.min(...deck.map((p) => p.z - p.depth / 2))).toBeGreaterThanOrEqual(40);
    expect(deck[0].z + deck[0].depth / 2).toBeCloseTo(wall, 5);
    for (let i = 1; i < deck.length; i++) expect(deck[i].width).toBeLessThan(deck[i - 1].width);
  });
});

// Task 170: runde Form, deshalb eigene Pruefung per Strahl von oben statt der Quader-Huellen oben
describe('Madison Square Garden: Trommel und Quader decken sich', () => {
  const parts = buildings.filter((b) => b.id.startsWith(`${MSG}-`));
  const group = createMsg(parts);
  group.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const drawn = (x, z) => {
    ray.set(new THREE.Vector3(x, 500, z), new THREE.Vector3(0, -1, 0));
    return ray.intersectObject(group, true).length > 0;
  };
  const solid = (x, z) => parts.some((p) => Math.abs(x - p.x) <= p.width / 2 && Math.abs(z - p.z) <= p.depth / 2);
  const TOL = 6; // m: die Treppe aus Quadern folgt dem Rund nur grob
  const near = (f, x, z) => [-TOL, 0, TOL].some((dx) => [-TOL, 0, TOL].some((dz) => f(x + dx, z + dz)));

  it('keine unsichtbare Wand und keine Huelle weit neben den Quadern', () => {
    for (let x = -775; x <= -570; x += 3) {
      for (let z = 40; z <= 195; z += 3) {
        if (solid(x, z)) expect(near(drawn, x, z), `Quader ohne Huelle bei ${x}, ${z}`).toBe(true);
        if (drawn(x, z)) expect(near(solid, x, z), `Huelle ohne Quader bei ${x}, ${z}`).toBe(true);
      }
    }
  }, 30000);

  it('nichts ragt mehr als 0,5 m ueber das Dach', () => {
    expect(new THREE.Box3().setFromObject(group).max.y).toBeLessThanOrEqual(Math.max(...parts.map(top)) + 0.5);
  });
});
