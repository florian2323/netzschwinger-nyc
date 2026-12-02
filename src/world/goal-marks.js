// Ziele zeichnen: roter Ring auf dem Dach und ein schwacher Lichtstrahl darueber, damit man sie von weitem findet.
// Erreichte Ziele werden gruen.
import * as THREE from 'three';
import { GOAL_RADIUS } from '../game/goals.js';

const RED = 0xff2a2a;
const GREEN = 0x3ce07a;
const BEAM_HEIGHT = 120; // m

export function createGoalMarks(goals) {
  const group = new THREE.Group();
  const ring = new THREE.TorusGeometry(GOAL_RADIUS, 0.5, 8, 32).rotateX(Math.PI / 2);
  const beam = new THREE.CylinderGeometry(1, 1, BEAM_HEIGHT, 8, 1, true).translate(0, BEAM_HEIGHT / 2, 0);
  for (const g of goals) {
    const mark = new THREE.Group();
    mark.add(new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: RED })));
    mark.add(new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.25, depthWrite: false })));
    mark.position.set(g.x, g.y + 0.5, g.z);
    group.add(mark);
  }
  return group;
}

// Ziel i als erreicht faerben
export function markReached(group, i) {
  for (const m of group.children[i].children) m.material.color.setHex(GREEN);
}
