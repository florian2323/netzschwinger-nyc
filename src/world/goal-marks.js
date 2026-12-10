// Ziele zeichnen: roter Ring auf dem Dach und ein schwacher Lichtstrahl darueber, damit man sie von weitem findet.
// Erreichte Ziele werden gruen.
import * as THREE from 'three';
import { GOAL_RADIUS, THROUGH_RADIUS } from '../game/goals.js';

const RED = 0xff2a2a;
const GREEN = 0x3ce07a;
const BEAM_HEIGHT = 120; // m

export function createGoalMarks(goals) {
  const group = new THREE.Group();
  const ring = new THREE.TorusGeometry(GOAL_RADIUS, 0.5, 8, 32).rotateX(Math.PI / 2); // liegt auf dem Dach
  const upright = new THREE.TorusGeometry(THROUGH_RADIUS, 0.6, 8, 32).rotateY(Math.PI / 2); // steht quer zur x-Achse
  const turned = new THREE.TorusGeometry(THROUGH_RADIUS, 0.6, 8, 32); // quer zur z-Achse (axis 'z')
  const beam = new THREE.CylinderGeometry(1, 1, BEAM_HEIGHT, 8, 1, true).translate(0, BEAM_HEIGHT / 2, 0);
  for (const g of goals) {
    const mark = new THREE.Group();
    mark.add(new THREE.Mesh(g.through ? (g.axis === 'z' ? turned : upright) : ring, new THREE.MeshBasicMaterial({ color: RED })));
    // Durchflug-Ring (ESB) ohne Lichtstrahl: der stand direkt neben dem Start als roter Schleier im Bild (Task 42)
    if (!g.through) mark.add(new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.25, depthWrite: false })));
    mark.position.set(g.x, g.through ? g.y : g.y + 0.5, g.z);
    group.add(mark);
  }
  return group;
}

// Zeitrennen: nur Ziel `only` zeigen, in Rot. only = null: im Ziel, nichts zeigen; mit `reached` zurueck zum freien Spiel.
export function showMarks(group, only, reached = null) {
  group.children.forEach((mark, i) => {
    mark.visible = reached !== null || i === only;
    for (const m of mark.children) m.material.color.setHex(reached?.has(i) ? GREEN : RED);
  });
}

// Ziel i als erreicht faerben
export function markReached(group, i) {
  for (const m of group.children[i].children) m.material.color.setHex(GREEN);
}
