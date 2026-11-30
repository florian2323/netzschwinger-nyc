// Einstieg: Szene mit Boden, Licht und Gebaeuden; man startet auf dem Dach des Empire State Building.
import * as THREE from 'three';
import buildings from '../data/buildings.json';
import { createBuildings } from './world/buildings.js';
import { createControls } from './player/controls.js';
import { update, PHYSICS_DT } from './player/movement.js';
import { findAnchor } from './player/web.js';

const GROUND_SIZE = 1000; // Meter
const EYE_HEIGHT = 1.8; // Meter ueber den Fuessen
const START = { x: 0, y: 381, z: 0, vx: 0, vy: 0, vz: 0 }; // Mitte des Dachs des Empire State Building
const MAX_DT = 0.1; // s, groessere Spruenge (z. B. nach Tab-Wechsel) werden gekappt

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfd1e5); // Platzhalter, Farbe entscheidet Florian später

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
camera.position.set(START.x, START.y + EYE_HEIGHT, START.z);
camera.lookAt(250, START.y, 250); // waagerecht Richtung Stadt
let player = { ...START };
let rope = null; // haengender Faden { x, y, z, length } oder null; length gemessen ab den Fuessen

function shoot(dir = camera.getWorldDirection(new THREE.Vector3())) {
  const eye = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
  const hit = findAnchor(eye, { x: dir.x, y: dir.y, z: dir.z }, buildings);
  rope = hit && { x: hit.x, y: hit.y, z: hit.z, length: Math.hypot(hit.x - player.x, hit.y - player.y, hit.z - player.z) };
  return rope;
}
const release = () => { rope = null; };
const { readInput } = createControls(camera, renderer.domElement, { onShoot: () => shoot(), onRelease: release });

// Testzugang fuer scripts/browser-check.mjs: Figur setzen, Blick richten, Schuss in eine feste Richtung
window.netzschwinger = {
  place: (x, y, z) => { player = { ...START, x, y, z }; camera.position.set(x, y + EYE_HEIGHT, z); },
  look: (x, y, z) => camera.lookAt(x, y, z),
  shoot: (x, y, z) => shoot(new THREE.Vector3(x, y, z).normalize()),
  release,
};

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.5));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(200, 400, 100);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE),
  new THREE.MeshStandardMaterial({ color: 0x808080 }),
);
ground.rotation.x = -Math.PI / 2; // Ebene liegt flach, y zeigt nach oben
scene.add(ground);
scene.add(createBuildings(buildings));

const web = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
  new THREE.LineBasicMaterial({ color: 0xffffff }), // Platzhalter, Aussehen entscheidet Florian spaeter
);
web.frustumCulled = false; // die Linie aendert sich jedes Bild, ihre Huelle wird nicht nachgefuehrt
scene.add(web);
const HAND_BELOW_EYE = 0.4; // m, der Faden beginnt etwas unter dem Auge, sonst sieht man ihn nicht

function drawWeb() {
  web.visible = rope !== null;
  if (!rope) return;
  const pos = web.geometry.attributes.position;
  pos.setXYZ(0, camera.position.x, camera.position.y - HAND_BELOW_EYE, camera.position.z);
  pos.setXYZ(1, rope.x, rope.y, rope.z);
  pos.needsUpdate = true;
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let pending = 0; // noch nicht gerechnete Zeit in s
renderer.setAnimationLoop(() => {
  pending += Math.min(clock.getDelta(), MAX_DT);
  const input = readInput();
  while (pending >= PHYSICS_DT) {
    player = update(player, input, PHYSICS_DT, buildings, START, rope);
    if (player.restarted) rope = null;
    pending -= PHYSICS_DT;
  }
  camera.position.set(player.x, player.y + EYE_HEIGHT, player.z);
  drawWeb();
  renderer.render(scene, camera);
});
