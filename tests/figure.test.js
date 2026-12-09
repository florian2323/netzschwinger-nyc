// Bot-Designs: acht Designs, jedes mit eigener Grund- und Erkennungsfarbe.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BOT_STYLES, styleMark, backHeadGeometry, torsoGeometry, createLimbs, poseFigure, ARM_PART, LEG_PART } from '../src/world/figure.js';

describe('Bot-Designs', () => {
  it('acht Designs, Erkennungsfarben alle verschieden, unbekanntes Design faellt auf a zurueck', () => {
    expect(BOT_STYLES).toHaveLength(8);
    expect(new Set(BOT_STYLES.map(styleMark)).size).toBe(8);
    expect(styleMark('zz')).toBe(styleMark('a'));
  });
});

describe('Hinterkopfblatt (Task 161)', () => {
  // Punkt der Schale, an dem die Blattstelle (x von links, y von oben, 0..1) liegt
  const at = (x, y) => {
    const { uv, position } = backHeadGeometry().attributes;
    let best = 0;
    const dist = (i) => Math.hypot(uv.getX(i) - x, uv.getY(i) - (1 - y));
    for (let i = 1; i < uv.count; i++) if (dist(i) < dist(best)) best = i;
    return { x: position.getX(best), y: position.getY(best), z: position.getZ(best) };
  };
  it('Mitte liegt hinten, links ist von hinten gesehen links, oben ist oben', () => {
    const mid = at(0.5, 0.5);
    expect(mid.z).toBeLessThan(-0.12); // Blick der Figur ist +z
    expect(Math.abs(mid.x)).toBeLessThan(0.02);
    // wer hinter der Figur steht und nach +z schaut, hat +x links
    expect(at(0.2, 0.5).x).toBeGreaterThan(0.08);
    expect(at(0.8, 0.5).x).toBeLessThan(-0.08);
    expect(at(0.5, 0.1).y).toBeGreaterThan(at(0.5, 0.9).y);
  });
});

describe('Gelenke (Task 163)', () => {
  const figure = () => {
    const g = new THREE.Group();
    g.userData = createLimbs(g, new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial());
    return g;
  };
  const world = (o) => o.getWorldPosition(new THREE.Vector3());
  // Knie beugt nur nach hinten (+x), Ellbogen nur nach vorn (-x), Hand und Fuss bleiben am Glied
  const check = (g) => {
    g.updateMatrixWorld(true);
    for (const [name, sign, len] of [['armR', -1, ARM_PART], ['armL', -1, ARM_PART], ['legR', 1, LEG_PART], ['legL', 1, LEG_PART]]) {
      const { joint, end } = g.userData[name].userData;
      expect(joint.rotation.x * sign).toBeGreaterThanOrEqual(0);
      expect(Math.abs(joint.rotation.x)).toBeLessThanOrEqual(2.4);
      expect([joint.rotation.y, joint.rotation.z].map(Math.abs)).toEqual([0, 0]);
      expect(end.parent).toBe(joint);
      expect(world(joint).distanceTo(world(g.userData[name]))).toBeCloseTo(len, 5);
      expect(world(end).distanceTo(world(joint))).toBeLessThan(len + 0.01);
    }
  };
  it('in jeder Haltung: am Seil, im Flug, beim Laufen, im Stand, Geist ohne Tempo', () => {
    const g = figure();
    for (let vy = -60; vy <= 60; vy += 5) {
      for (const hit of [null, { x: 10, y: 80, z: 30 }]) {
        poseFigure(g, { x: 0, y: 20, z: 0, vx: 0, vy, vz: 20 }, hit);
        check(g);
      }
    }
    for (let z = 0; z < 8; z += 0.2) {
      poseFigure(g, { x: 0, y: 0, z, vx: 0, vy: 0, vz: 10 }, null);
      check(g);
    }
    for (const state of [{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, { x: 0, y: 5, z: 0 }]) {
      poseFigure(g, state, null);
      check(g);
    }
  });
  it('die Hand am Seil liegt auf der Linie zum Anker, auch mit gebeugtem Ellbogen', () => {
    const g = figure();
    const hit = { x: 12, y: 60, z: 25 };
    poseFigure(g, { x: 0, y: 10, z: 0, vx: 3, vy: 20, vz: 15 }, hit);
    g.updateMatrixWorld(true);
    const shoulder = new THREE.Vector3(0, 11.42, 0); // Zielrichtung ab der Schulterhoehe ueber den Fuessen
    const toAnchor = new THREE.Vector3(hit.x, hit.y, hit.z).sub(shoulder).normalize();
    const toHand = world(g.userData.armR.userData.end).sub(world(g.userData.armR)).normalize();
    expect(toHand.dot(toAnchor)).toBeGreaterThan(0.999);
  });
  it('beim Laufen schwingen Arm und Bein einer Seite gegengleich', () => {
    const g = figure();
    poseFigure(g, { x: 0, y: 0, z: 0.5, vx: 0, vy: 0, vz: 10 }, null);
    const { armR, legR, legL } = g.userData;
    expect(armR.rotation.x * legR.rotation.x).toBeLessThan(0);
    expect(legR.rotation.x * legL.rotation.x).toBeLessThan(0);
  });
});

describe('Sportlicher Rumpf (Task 183)', () => {
  // Breite des Rumpfes (x) in Hoehe y
  const width = (y) => {
    const p = torsoGeometry().attributes.position;
    let w = 0;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < 0.03) w = Math.max(w, Math.abs(p.getX(i)));
    return 2 * w;
  };
  it('Schultern mindestens 1,5-mal so breit wie die Hueften', () => {
    expect(width(1.37)).toBeGreaterThanOrEqual(1.5 * width(0.97));
  });
  it('Blatt: Mitte der Zeichnung liegt vorn (+z), u waechst nach +x, v nach oben', () => {
    const { uv, position: p } = torsoGeometry().attributes;
    const at = (u) => { let b = 0; for (let i = 1; i < uv.count; i++) if (Math.abs(uv.getX(i) - u) + Math.abs(p.getY(i) - 1.2) < Math.abs(uv.getX(b) - u) + Math.abs(p.getY(b) - 1.2)) b = i; return b; };
    expect(p.getZ(at(0.25))).toBeGreaterThan(0.1);
    expect(p.getZ(at(0.75))).toBeLessThan(-0.1);
    expect(p.getX(at(0.5))).toBeGreaterThan(0.1);
    expect(p.getX(at(0))).toBeLessThan(-0.1);
    const v = (i) => uv.getY(i);
    expect(v(at(0.25) )).toBeGreaterThan(0.2);
  });
  it('Dreiecke je Figur: mit neuem Rumpf hoechstens doppelt so viele wie mit der alten Kapsel', () => {
    const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
    const g = new THREE.Group();
    createLimbs(g, new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial());
    let limbs = 0;
    g.traverse((o) => { if (o.isMesh) limbs += tri(o.geometry); });
    const rest = limbs + tri(new THREE.SphereGeometry(0.15, 16, 12)); // Gliedmassen und kleinster Kopf (Maske)
    const alt = rest + tri(new THREE.CapsuleGeometry(0.2, 0.45, 4, 10));
    expect(rest + tri(torsoGeometry())).toBeLessThanOrEqual(2 * alt);
  });
});
