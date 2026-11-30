// Einstieg: Szene mit Boden, Licht und Gebaeuden; Ego-Blick vom Dach des Empire State Building.
import * as THREE from 'three';
import buildings from '../data/buildings.json';
import { createBuildings } from './world/buildings.js';
import { createControls } from './player/controls.js';

const GROUND_SIZE = 1000; // Meter
const EYE_HEIGHT = 1.8; // Meter ueber dem Dach
const START_ROOF = 381; // Dach des Empire State Building

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfd1e5); // Platzhalter, Farbe entscheidet Florian später

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
camera.position.set(8, START_ROOF + EYE_HEIGHT, 8); // Dachkante, Dach ist 20 x 20 m
camera.lookAt(250, 50, 250); // schraeg nach unten auf die Stadt
createControls(camera, renderer.domElement);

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

renderer.setAnimationLoop(() => renderer.render(scene, camera));
