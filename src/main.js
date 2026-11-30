// Einstieg: Szene mit Boden, Licht und drehbarer Kamera.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import buildings from '../data/buildings.json';
import { createBuildings } from './world/buildings.js';

const GROUND_SIZE = 1000; // Meter

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfd1e5); // Platzhalter, Farbe entscheidet Florian später

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 5000);
camera.position.set(600, 350, 600);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 150, 0);
controls.update();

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
