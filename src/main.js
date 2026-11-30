// Einstieg: Szene mit Boden, Licht und Gebaeuden; man startet auf dem Dach des Empire State Building.
import * as THREE from 'three';
import buildings from '../data/buildings.json';
import { createBuildings } from './world/buildings.js';
import { createControls } from './player/controls.js';
import { update } from './player/movement.js';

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
const { readInput } = createControls(camera, renderer.domElement);
let player = { ...START };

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

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), MAX_DT);
  player = update(player, readInput(), dt, buildings, START);
  camera.position.set(player.x, player.y + EYE_HEIGHT, player.z);
  renderer.render(scene, camera);
});
