// Einstieg: Szene mit Boden, Licht und Gebaeuden aus OSM; man startet oben auf dem Empire State Building.
import * as THREE from 'three';
import { createBuildings, updateDetail, detailDistance } from './world/buildings.js';
import { buildings, bridges, startPoint, GROUND, ESB_ID, towerPoles, holdBoxes } from './world/city.js';
import { createHolds } from './world/holds.js';
import { createRooftops } from './world/rooftops.js';
import { createBridges } from './world/bridges.js';
import { createBridgeDetails, hideBlocks, bridgeStyleFromUrl } from './world/bridge-details.js';
import { mergeByMaterial } from './world/merge.js';
import { createChryslerCrown, createEsbTop, esbAntennaIds, createOneWtc, oneWtcIds, createLiberty, createFlatiron, FLATIRON, createHudsonYards, HUDSON_YARDS, createMsg, MSG, createUno, UNO, createUnAssembly, UN_ASSEMBLY, createRockefeller, ROCKEFELLER, createDailyNews, DAILY_NEWS, createMetLife, MET_LIFE, createNyLife, NY_LIFE, createBankOfAmerica, BOA, createNewYorker, NEW_YORKER, createSpiral, SPIRAL, landmarkStyleFromUrl } from './world/landmarks.js';
import { createPark } from './world/park.js';
import { createSky, followSun, lightFromUrl } from './world/sky.js';
import { createFps } from './fps.js';
import { createComic, comicFromUrl } from './world/comic.js';
import { riftSpot, createRiftGate, loadRift, saveRift } from './game/rift.js';
import { createRiftLook } from './world/rift-look.js';
import { createGrid } from './world/grid.js';
import { texturedGround, addRoofs, tileAt, updateOrtho, sharpCount } from './world/ortho.js';
import { addWindows } from './world/windows.js';
import { createLamps } from './world/lamps.js';
import { applyFacades, styleFromUrl } from './world/facade.js';
import { createControls } from './player/controls.js';
import { createMenu, createShotHint, menuWanted, FREE } from './ui/menu.js';
import { createWayfinder, edgePointer, pointerText } from './ui/wayfinder.js';
import { createSound } from './ui/sound.js';
import { createEditor } from './ui/editor.js';
import { followCamera } from './player/follow.js';
import { loadAvatar, saveAvatar } from './game/avatar.js';
import { update, jump, standing, PHYSICS_DT, reelIn, tuneFrom } from './player/movement.js';
import { findAnchor, autoPole, pivot, prepareAnchors, MAX_WEB_DISTANCE } from './player/web.js';
import { polePositions, createPoles, POLE_LENGTH } from './world/poles.js';
import { createBot, loadPool, savePool } from './game/bot.js';
import { createGoals, createTracker, FREE_RINGS, raceGoals } from './game/goals.js';
import { createRace, loadBest, raceTime, ROUTES, TOURS, stopLabel } from './game/race.js';
import { createGhostRun, ghostPose } from './game/ghost.js';
import { createRecorder } from './game/recorder.js';
import { createGoalMarks, markReached, showMarks } from './world/goal-marks.js';
import { createFigure, poseFigure, figureStyleFromUrl, BOT_STYLES, styleMark } from './world/figure.js';
import { releaseBoost, takeUp, align, turn, reelPress, REEL_STEP, SWING_PUSH, RELEASE_BOOST } from './physics/rope.js';
import { G } from './physics/gravity.js';
import { wrapStep, ropePath } from './physics/wrap.js';

const EYE_HEIGHT = 1.8; // Meter ueber den Fuessen
const START = startPoint();
const MAX_DT = 0.1; // s, groessere Spruenge (z. B. nach Tab-Wechsel) werden gekappt
const NEAR = 10; // m, so weit um die Figur sucht die Physik je Schritt nach Gebaeuden (ein Schritt ist hoechstens etwa 1 m)
const near = createGrid(buildings);
// Hilfen zum Ausprobieren, per Adresse abschaltbar: ?anker=aus, ?schwung=aus, ?sprung=aus (auch kombiniert mit &)
const params = new URLSearchParams(window.location.search);
const AUTO_ANCHOR = params.get('anker') !== 'aus'; // Faden sucht sich den besten Mast im Blickfeld
// Spielgefuehl zur Wahl (Florian: fuehlt sich etwas wie auf dem Mond an): ?gefuehl=a | b | c
// a = wie bisher; b = sanftere Hilfen; c = schwerer: staerkere Schwerkraft, schnellere Boegen, etwas mehr Schub zum Ausgleich
const FEELS = {
  a: { gravity: G, swing: SWING_PUSH, jump: RELEASE_BOOST },
  b: { gravity: G, swing: 2.5, jump: 3 },
  c: { gravity: 16, swing: 5, jump: 6 },
};
const FEEL = FEELS[params.get('gefuehl')] ?? FEELS.a;
const SWING = params.get('schwung') === 'aus' ? 0 : FEEL.swing; // Schwung-Zug am Seil in m/s^2
const JUMP = params.get('sprung') === 'aus' ? 0 : FEEL.jump; // Sprung beim Loslassen in m/s
// ?kissen=b: frontal keine Hilfe, streifend kein Tempoverlust, kein Abstoss (Task 153)
// Kissen Standard seit 2026-12-09 (Florian): Variante c, Polster ueber Paare bis 5 m gespannt, schraege Ecken, lenkt mit
// vollem Tempo um (src/player/movement.js, KISSEN_*). ?kissen=a: das alte Polster ohne diese Regeln
// ?abprall=a: erste Abprallregel (Task 67), ?abprall=b: die aus Task 67, vor Task 80, ?abprall=d: fester kleiner Stoss (Task 90)
// Standard seit Task 93 (Florian): ohne Ausrichten auf die Flugbahn, ohne Abbiegen mit A/D, Seil um Hauskanten
// ?kreuzung=b: Ausrichten auf die Flugbahn und Abbiegen mit A/D (Task 68); ?kurve=b dazu: Weiterdrehen in der Luft (Task 83)
// ?wand=b: Polster vor Waenden ohne Extraschub, man rutscht nur mit dem Tempo entlang der Wand weiter (Task 86)
// ?luft=b: am Seil im Schwung verschiebt WASD nur ein Zehntel, kein Kreisen um das Haus (Task 189)
// ?seil=a: das Seil legt sich nicht um Hauskanten (Task 92, Standard seit Task 93)
// ?ecke=b: wer eine Hausecke nur knapp streift, wird bei gleicher Flugrichtung seitlich vorbeigeschoben (Task 87)
const TUNE = tuneFrom((name) => params.get(name), { swing: SWING, gravity: FEEL.gravity }); // Standard und Schalter: src/player/movement.js

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); // Retina (2) rechnet die vierfache Pixelzahl; 1,5 machte den Luefter noch laut
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // nur neu rechnen, wenn sich die Schattenkarte bewegt (followSun)
document.body.appendChild(renderer.domElement);
const comicStart = comicFromUrl(params);
const comic = createComic(renderer, comicStart); // Comic-Welt: ?comic=1|2|3 startet darin, ?welt=0.5 haelt den Uebergang an

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
camera.position.set(START.x, START.y + EYE_HEIGHT, START.z);
camera.lookAt(250, START.y, 250); // waagerecht Richtung Stadt
let player = { ...START };
let rope = null; // haengender Faden { x, y, z, length } oder null; length gemessen ab den Fuessen

// Masten (und unten Lampen) rechnet das Spiel erst nach dem ersten Bild, waehrend das Startmenue zu sehen ist: zusammen
// etwa 0,7 s, rund 40 % der Startzeit (Task 48). Das Feld wird spaeter gefuellt; Bots und Anker halten dieselbe Referenz.
const poles = [];
const goals = createGoals(buildings, START); // Ziele (Florian): rote Kreise auf markanten Daechern
const goalTracker = createTracker(goals);
const lapGoals = raceGoals(goals); // Ziele der Strecken: dazu die freien Ringe (Task 191)
// Riss in die Comic-Welt (Florian 2026-12-07): oeffnet sich nach der ersten geschafften Strecke, durchschwingen wechselt die Welt.
// Taste K wechselt ebenfalls, aber erst wenn der Riss offen ist. ?comic=... oeffnet ihn sofort (zum Ausprobieren).
const riftState = loadRift();
if (comicStart.on) riftState.open = true;
const RIFT = riftSpot(buildings, START);
const riftGate = createRiftGate(RIFT);
const riftLook = createRiftLook(RIFT);
riftLook.mesh.visible = riftState.open;
scene.add(riftLook.mesh);
const riftNote = document.createElement('div');
riftNote.style.cssText = 'position:fixed;top:30%;left:50%;transform:translateX(-50%);padding:10px 18px;font:bold 20px sans-serif;color:#fff;'
  + 'background:#e0207a;border:3px solid #111;box-shadow:5px 5px 0 #111;display:none;pointer-events:none;text-align:center;';
document.body.appendChild(riftNote);
let riftNoteUntil = 0;
function note(text) { riftNote.textContent = text; riftNote.style.display = 'block'; riftNoteUntil = performance.now() + 5000; }
function openRift() {
  if (riftState.open) return;
  riftState.open = true;
  riftLook.mesh.visible = true;
  saveRift(riftState);
  note('Ein Riss hat sich geöffnet! Folge dem Pfeil.');
}
function switchWorld() {
  const comicNow = comic.toggle();
  if (comicNow && !riftState.visited) { riftState.visited = true; saveRift(riftState); }
  sound.goal();
}
window.addEventListener('keydown', (e) => { if (e.code === 'KeyK' && !e.repeat && !e.metaKey && !e.ctrlKey && riftState.open) switchWorld(); });

// Bots zum Zuschauen (Florian): lernen gleichzeitig mit derselben Physik in derselben Stadt, jeder mit eigenem Zufall.
// Taste B: Kamera folgt dem naechsten Bot, nach dem letzten zurueck zu einem selbst. ?bot=aus schaltet sie ab, ?bots=5 die Anzahl.
const BOT = params.get('bot') !== 'aus';
const BOT_COUNT = BOT ? Math.max(1, Math.min(8, Number(params.get('bots')) || 3)) : 0;
// ?botnach=0.5: Anteil der Versuche, die den schnellsten Weg nur nachfliegen (Task 106); der Rest probiert Neues
const IMPROVE = params.has('botnach') ? 1 - Math.max(0, Math.min(1, Number(params.get('botnach')))) : undefined;
const botPool = loadPool(); // Bots tauschen ihre besten Einstellungen (Task 46) und behalten sie ueber die Sitzung (Task 70)
botPool.changed = () => savePool(botPool);
const makeBots = (pool, route) => Array.from({ length: BOT_COUNT }, () => createBot({ start: START, near, poles, tune: TUNE, jump: JUMP, goals: route ? lapGoals : goals, pool, route, improve: IMPROVE })); // starten wie man selbst oben auf dem ESB
const freeBots = makeBots(botPool, null);
let ghosts = freeBots; // die Bots, die gerade fliegen
// Im Zeitrennen (Task 101) fliegen sie die Strecke des Spielers, mit eigenem gespeicherten Wissen je Strecke (Task 100); ihre
// Bestzeit zaehlt nicht. Sie machen beim naechsten Rennen dort weiter, wo sie waren; ?botstart=b: sie starten jedes Mal mit einem selbst
const BOTS_RESTART = params.get('botstart') === 'b';
const routeCrews = new Map(); // je Strecken-Id { route, pool, bots }
let crew = null; // die der laufenden Strecke; null = freie Ziele
function flyBots(def) {
  if (def && (BOTS_RESTART || !routeCrews.has(def.id))) {
    const pool = loadPool(undefined, def.id);
    pool.changed = () => savePool(pool);
    routeCrews.set(def.id, { route: def, pool, bots: makeBots(pool, def) });
  }
  crew = def ? routeCrews.get(def.id) : null;
  ghosts = crew?.bots ?? freeBots;
  prevBots = []; // nicht zwischen zwei verschiedenen Bots zeichnen
}
let watched = -1; // Index des Bots, dem die Kamera folgt; -1 = eigene Figur
let watching = false;
window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyB' || !ghosts.length || e.repeat) return;
  watched = watched + 1 < ghosts.length ? watched + 1 : -1;
  watching = watched >= 0;
});
// Ton (Task 60, 61, 181): startet mit dem ersten Klick (Browser-Regel), M schaltet stumm
const sound = createSound({ music: params.get('musik') !== '0' }); // ?musik=0: ohne Hintergrundmusik
window.addEventListener('pointerdown', () => sound.unlock(), true);
window.addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !e.metaKey && !e.ctrlKey) sound.toggleMute(); });
document.addEventListener('visibilitychange', () => sound.hide(document.hidden));
// Flugschreiber: die letzten 20 s der eigenen Figur, F9 speichert sie als Datei (src/game/recorder.js)
const recorder = createRecorder(PHYSICS_DT);
const recLook = new THREE.Vector3(); // Blickrichtung fuer den Neigungswinkel
window.addEventListener('keydown', (e) => {
  if (e.code !== 'F9' || e.repeat) return;
  e.preventDefault();
  const data = recorder.dump({ saved: new Date().toISOString(), url: location.search, tune: TUNE, start: START });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  link.download = `flug-${data.saved.slice(0, 19).replace(/[:T]/g, '-')}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
});
function shoot(dir = camera.getWorldDirection(new THREE.Vector3())) {
  const eye = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
  const hit = findAnchor(eye, { x: dir.x, y: dir.y, z: dir.z }, buildings, MAX_WEB_DISTANCE, poles, AUTO_ANCHOR);
  let p = hit && pivot(hit); // Drehpunkt; gezeichnet wird der Faden bis zum Treffer (hit)
  if (p && TUNE.flow) p = align(player, p, dir);
  rope = hit && { ...p, hit, pole: hit.pole, length: Math.hypot(p.x - player.x, p.y - player.y, p.z - player.z) };
  reelLeft = 1;
  sound.shot();
  recorder.event('shot', { eye, dir: { x: dir.x, y: dir.y, z: dir.z }, hit: hit ? { x: hit.x, y: hit.y, z: hit.z, pole: !!hit.pole } : null });
  return rope;
}
const release = (jump = true) => {
  if (rope && jump) player = releaseBoost(player, JUMP, rope);
  if (rope) recorder.event('release', { jump });
  rope = null;
  reelLeft = 1;
};
// Einholen: je Leertaste 10 % kuerzer, hoechstens 4 m (rope.js reelPress), verteilt ueber REEL_TIME, damit es nicht ruckelt
const REEL_TIME = 0.2; // s
let reelLeft = 1; // noch einzuholender Faktor (1 = nichts)
const reelOnce = () => { if (rope) { reelLeft *= reelPress(rope.length * reelLeft); recorder.event('reel'); } }; // 10 %, hoechstens 4 m je Druck (rope.js)
let jumpWanted = false; // Leertaste ohne Faden: springen (Florian), ausgefuehrt im naechsten Physikschritt
const spaceKey = () => { if (rope) reelOnce(); else jumpWanted = true; };
const shotHint = createShotHint(); // „Klick: Faden schießen“ bis zum allerersten Schuss (Task 230)
const { readInput, lock, hint } = createControls(camera, renderer.domElement, { onShoot: () => { shoot(); shotHint.shot(); }, onRelease: () => release(), onReel: spaceKey });

// Startmenue ueber der laufenden Stadt (?menu=aus ueberspringt es); solange es offen ist, keine Hinweiszeile
// „Avatar gestalten“ oeffnet den Editor; nach Fertig oder Abbrechen zurueck ins Menue
const editor = createEditor({ onClose: (saved) => { if (saved) rebuildOwnBody(); menu?.show(); } });
// Pause (Task 57): Physik, Bots und damit ihre Uhr stehen, bis die Maus wieder gefangen ist. „Weiter“ allein genuegt nicht:
// kurz nach Esc lehnt der Browser das Fangen ab, dann liefe das Spiel ohne Steuerung weiter; so bleibt das Menue stehen.
let paused = false;
const menu = menuWanted() ? createMenu({
  onPlay: (choice) => { if (choice) selectRoute(choice); if (paused) menu.show(); else hint.hidden = false; lock(); },
  onAvatar: () => editor.open(),
  routes: () => [...ROUTES, ...TOURS].map((r) => { const best = loadBest(r.id); return { ...r, best: best === null ? null : raceTime(best) }; }),
}) : null;
if (menu) hint.hidden = true;
function pause() {
  if (!menu || menu.open || editor.open_) return; // schon im Menue oder Editor
  paused = true;
  hint.hidden = true;
  menu.pause(racing ? routeId : FREE);
}
function resume() {
  paused = false;
  menu?.hide();
}
// Esc bei gefangener Maus sieht die Seite nicht als Taste, nur dass die Maus frei wird (auch beim Fensterwechsel)
document.addEventListener('pointerlockchange', () => { shotHint.show(!!document.pointerLockElement); if (document.pointerLockElement) resume(); else pause(); });
window.addEventListener('keydown', (e) => { if (e.code === 'Escape') pause(); }); // Maus war schon frei

// Testzugang fuer scripts/browser-check.mjs: Figur setzen, Blick richten, Schuss in eine feste Richtung
window.netzschwinger = {
  play: () => { resume(); addPolesAndLamps(); }, // Menue schliessen
  sound: () => sound.state(),
  state: () => ({ paused, player, botTime: ghosts[0]?.bot.time ?? 0, knots: rope ? ropePath(rope).length - 1 : 0 }),
  place: (x, y, z, vx = 0, vy = 0, vz = 0) => { resume(); addPolesAndLamps(); fixedView = null; player = { ...START, x, y, z, vx, vy, vz }; camera.position.set(x, y + EYE_HEIGHT, z); },
  tie: (x, y, z) => { rope = { x, y, z, hit: { x, y, z }, length: Math.hypot(x - player.x, y - player.y, z - player.z) }; }, // Seil an einen festen Punkt
  // Spiel anhalten und von (x, y, z) auf (lx, ly, lz) schauen, Figur und Faden bleiben im Bild
  freeze: (x, y, z, lx, ly, lz) => { paused = true; pending = 0; fixedView = { from: [x, y, z], to: [lx, ly, lz] }; },
  look: (x, y, z) => camera.lookAt(x, y, z),
  shoot: (x, y, z) => shoot(new THREE.Vector3(x, y, z).normalize()),
  reel: reelOnce,
  avatar: (a) => { saveAvatar(a); rebuildOwnBody(); return loadAvatar(); }, // Avatar setzen (Tests, z. B. mit Zeichnung)
  editor, // Editor oeffnen und per editor.sheet zeichnen (Test, Task 74)
  behind: (on = !behind) => { behind = on; return behind; }, // Hinter-Sicht (Taste V)
  watch: () => { resume(); addPolesAndLamps(); watched = ghosts.length ? 0 : -1; watching = watched >= 0; return watching; },
  release: () => release(),
  // Bot-Wissen pruefen (Task 82): Bots ohne Zeichnen um so viele Sekunden weiterrechnen (ohne Grafikkarte waere Zuschauen zu langsam)
  learn: (seconds) => { addPolesAndLamps(); for (let t = 0; t < seconds; t += PHYSICS_DT) for (const g of ghosts) g.step(PHYSICS_DT); },
  // geladenes Wissen aus der frueheren Sitzung und was die Bots gerade fliegen; im Rennen dazu Strecke und ihre Abschnitte
  bots: () => ({
    memory: botPool.memory, route: crew?.route.id ?? null, legs: crew?.pool.legs ?? null,
    flying: ghosts.map(({ bot }) => ({ tries: bot.tries, score: bot.bestScore, trial: bot.trial, goals: bot.goals, best: bot.reachedAt.length })),
  }),
  race: (id) => (id ? selectRoute(id) : toggleRace()), // Zeitrennen (Taste T) oder Auswahl wie im Menue
  sharpTiles: sharpCount, // Luftbild-Kacheln, die gerade scharf geladen sind
  // Kennzahlen eines Bildes von (x, y, z) mit Blick auf (lx, ly, lz): Zeichenaufrufe, Dreiecke, Renderzeit (scripts/perf.mjs)
  stats: (x, y, z, lx, ly, lz) => {
    resume();
    addPolesAndLamps();
    player = { ...START, x, y, z };
    camera.position.set(x, y + EYE_HEIGHT, z);
    camera.lookAt(lx, ly, lz);
    updateOrtho(camera.position);
    updateDetail(city, camera.position, FULL_DETAIL ? Infinity : detailDistance((2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / renderer.domElement.height));
    renderer.render(scene, camera); // einmal zum Aufwaermen (Shader uebersetzen)
    const t0 = performance.now();
    renderer.render(scene, camera);
    const ms = performance.now() - t0;
    return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ms: Math.round(ms * 10) / 10 };
  },
};

const { sky, sun } = createSky(scene, 4000); // wandert mit der Kamera, bleibt so innerhalb ihrer Sichtweite (5000 m)

const ground = texturedGround(GROUND, renderer); // Luftbild: Strassen, Parks, Fluesse (je Kachel eine Ebene, empfangen Schatten)
scene.add(ground);
// je Luftbild-Kachel ein Materialpaar (nah: volle Fenster, fern: Mittelwert); Daecher aus dem Bild ihrer Kachel
const tileMaterials = new Map();
function materialsAt(x, z) {
  const tile = tileAt(x, z);
  if (!tileMaterials.has(tile.name)) {
    const make = (simple) => addWindows(addRoofs(new THREE.MeshStandardMaterial({ color: 0xffffff }), tile, renderer), simple);
    tileMaterials.set(tile.name, { near: make(false), far: make(true) });
  }
  return tileMaterials.get(tile.name);
}
const city = createBuildings(buildings, materialsAt);
applyFacades(city, buildings, styleFromUrl()); // Fassaden-Variante: ?fassade=a | c
for (const m of city.children) m.castShadow = true; // empfangen: buildings.js
scene.add(city);
if (holdBoxes.length) { // Halte-Dinge (Standard, ?halt=a aus): eigene Farben statt Hausfassade
  hideBlocks(city, buildings, holdBoxes.map((b) => b.id));
  scene.add(createHolds(holdBoxes));
}
const FULL_DETAIL = new URLSearchParams(location.search).has('voll'); // ?voll: alles im vollen Material, zum Vergleichen
let polesAdded = false;
function addPolesAndLamps() {
  if (polesAdded) return;
  polesAdded = true;
  poles.push(...polePositions(buildings, near), ...towerPoles); // dazu die Masten der Brooklyn-Tuerme (tower-shape.js)
  prepareAnchors(buildings, poles); // Suchindex jetzt, nicht erst beim ersten Schuss
  scene.add(createPoles(poles.filter((p) => !p.hold))); // Masten an den Fassaden
  scene.add(createLamps(buildings, GROUND)); // Strassenlampen
  scene.add(createRooftops(buildings)); // Dachaufbauten (Task 184), nur Bild
  renderer.shadowMap.needsUpdate = true;
  window.netzschwinger.polesReadyMs = Math.round(performance.now());
}
requestAnimationFrame(() => setTimeout(addPolesAndLamps, 0)); // nach dem ersten Bild
scene.add(createBridges(bridges)); // Fahrbahnen und Tragseile der East-River-Bruecken
if (landmarkStyleFromUrl() === 'b') { // Wahrzeichen-Details, ?wahrzeichen=a: schlicht
  scene.add(mergeByMaterial(createChryslerCrown(buildings.filter((b) => b.id.startsWith('chrysler-')))));
  const esbParts = buildings.filter((b) => b.id.startsWith(`${ESB_ID}-`));
  scene.add(mergeByMaterial(createEsbTop(esbParts)));
  hideBlocks(city, buildings, esbAntennaIds(esbParts));
  const wtcParts = buildings.filter((b) => b.id.startsWith('one-wtc-'));
  scene.add(mergeByMaterial(createOneWtc(wtcParts)));
  hideBlocks(city, buildings, oneWtcIds(wtcParts));
  const libertyParts = buildings.filter((b) => b.id.startsWith('liberty-'));
  scene.add(mergeByMaterial(createLiberty(libertyParts)));
  hideBlocks(city, buildings, libertyParts.map((b) => b.id));
  const flatironParts = buildings.filter((b) => b.id.startsWith(`${FLATIRON}-`));
  scene.add(mergeByMaterial(createFlatiron(flatironParts)));
  hideBlocks(city, buildings, flatironParts.map((b) => b.id));
  const hudsonParts = buildings.filter((b) => b.id.startsWith(`${HUDSON_YARDS}-`));
  scene.add(mergeByMaterial(createHudsonYards(hudsonParts)));
  hideBlocks(city, buildings, hudsonParts.map((b) => b.id));
  const msgParts = buildings.filter((b) => b.id.startsWith(`${MSG}-`));
  scene.add(mergeByMaterial(createMsg(msgParts)));
  hideBlocks(city, buildings, msgParts.map((b) => b.id));
  const unoParts = buildings.filter((b) => b.id.startsWith(`${UNO}-`));
  scene.add(mergeByMaterial(createUno(unoParts)));
  hideBlocks(city, buildings, unoParts.map((b) => b.id));
  const assemblyParts = buildings.filter((b) => b.id.startsWith(`${UN_ASSEMBLY}-`));
  scene.add(mergeByMaterial(createUnAssembly(assemblyParts)));
  hideBlocks(city, buildings, assemblyParts.map((b) => b.id));
  const rockParts = buildings.filter((b) => b.id.startsWith(`${ROCKEFELLER}-`));
  scene.add(mergeByMaterial(createRockefeller(rockParts)));
  hideBlocks(city, buildings, rockParts.map((b) => b.id));
  const newsParts = buildings.filter((b) => b.id.startsWith(`${DAILY_NEWS}-`));
  scene.add(mergeByMaterial(createDailyNews(newsParts)));
  hideBlocks(city, buildings, newsParts.map((b) => b.id));
  const metParts = buildings.filter((b) => b.id.startsWith(`${MET_LIFE}-`));
  scene.add(mergeByMaterial(createMetLife(metParts)));
  hideBlocks(city, buildings, metParts.map((b) => b.id));
  const nyLifeParts = buildings.filter((b) => b.id.startsWith(`${NY_LIFE}-`));
  scene.add(mergeByMaterial(createNyLife(nyLifeParts)));
  hideBlocks(city, buildings, nyLifeParts.map((b) => b.id));
  const boaParts = buildings.filter((b) => b.id.startsWith(`${BOA}-`));
  scene.add(mergeByMaterial(createBankOfAmerica(boaParts)));
  hideBlocks(city, buildings, boaParts.map((b) => b.id));
  const nyrParts = buildings.filter((b) => b.id.startsWith(`${NEW_YORKER}-`));
  scene.add(mergeByMaterial(createNewYorker(nyrParts)));
  hideBlocks(city, buildings, nyrParts.map((b) => b.id));
  const spiralParts = buildings.filter((b) => b.id.startsWith(`${SPIRAL}-`));
  scene.add(mergeByMaterial(createSpiral(spiralParts)));
  hideBlocks(city, buildings, spiralParts.map((b) => b.id));
  scene.add(createPark()); // Central Park als Farbfläche, die der Dunst nicht löscht
}
if (bridgeStyleFromUrl() === 'b') { // Brueckendetails: Spitzboegen, Gelaender, Fachwerk, abends Lichter (?bruecke=a: schlicht)
  const details = createBridgeDetails(bridges, buildings.filter((b) => b.use === 'bridge'), lightFromUrl() === 'abend');
  scene.add(mergeByMaterial(details.group)); // ein Zeichenaufruf je Material statt je Geländerstück (Task 47)
  hideBlocks(city, buildings, details.hidden);
}
const goalMarks = createGoalMarks(lapGoals); // Ziele, dann die freien Ringe (Task 190); im Rennen zeigt es nur das naechste Ziel
scene.add(goalMarks);
const freeTracker = createTracker(FREE_RINGS);
const goalHud = document.createElement('div'); // Anzeige oben in der Mitte: erreichte Ziele
goalHud.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);padding:4px 10px;font:14px monospace;color:#fff;'
  + 'background:rgba(0,0,0,0.5);border-radius:4px;pointer-events:none;white-space:pre;text-align:center;';
document.body.appendChild(goalHud);
const showGoals = (last) => { goalHud.textContent = `Ziele ${goalTracker.reached.size} / ${goals.length}${last ? ` · ${last}` : ''}`; };
showGoals();

// Zeitrennen (Task 58): Taste T setzt auf den Start und beginnt; nochmal T bricht ab (nach dem Zieleinlauf: neues Rennen).
// Die Strecke waehlt man im Menue (Task 59); T nimmt die zuletzt gewaehlte.
// Freies Schwingen bleibt der Standard; waehrend des Rennens leuchtet nur das naechste Ziel.
let routeId = 'midtown';
let route = null; // createRace der laufenden oder letzten Strecke
let racing = false;
let routeDef = null; // Strecke oder Tour, die laeuft
let tourNote = null; // Name des zuletzt erreichten Ziels der Tour und bis wann er steht
let tourNoteUntil = 0;
let ghostRun = null; // Geist der Bestzeit (Task 65): schreibt den Flug mit und haelt den Weg, gegen den man fliegt
function showRace() {
  if (route.tour) { // Task 192: keine Uhr, keine Bestzeit; nach jedem Ziel kurz sein Name
    const note = performance.now() < tourNoteUntil ? tourNote : null;
    goalHud.textContent = route.done ? `Tour geschafft\n${note ?? ''} · T neu` : `${note ? `${note}\n` : ''}${route.passed + 1}/${route.stops.length} ${stopLabel(routeDef.stops[route.passed])}`;
    return;
  }
  const best = route.best === null ? '–' : raceTime(route.best);
  // zwei kurze Zeilen: eine lange lief in schmalen Fenstern in die Tafel der Bots
  goalHud.textContent = route.done
    ? `Im Ziel: ${raceTime(route.time)}\nBeste ${best} · T neu`
    : `Zeit ${raceTime(route.time)} · Beste ${best}\n${route.passed + 1}/${route.stops.length} ${lapGoals[route.target].name}`;
}
// Wegweiser (Task 64): nur im Rennen, nicht in Pause, Menue oder beim Zuschauen
const wayfinder = createWayfinder();
const viewDir = new THREE.Vector3();
function showWay(from) {
  const free = !watching && !paused && !menu?.open && !editor.open_;
  const toRift = !racing && riftState.open && (!riftState.visited || comic.on); // hin, bis man einmal drin war; in der Comic-Welt zurueck
  const goal = free ? (racing && !route.done ? lapGoals[route.target] : toRift ? RIFT : null) : null;
  const p = goal && edgePointer(camera.position, camera.getWorldDirection(viewDir), goal, camera.fov, camera.aspect);
  wayfinder.show(p, p && pointerText(from, goal));
}
function toggleRace() { setRacing(!racing || route.done); }
function selectRoute(id) {
  if (id !== FREE) routeId = id;
  setRacing(id !== FREE);
}
function setRacing(on) {
  racing = on;
  freeTracker.forget();
  const def = [...ROUTES, ...TOURS].find((r) => r.id === routeId);
  routeDef = def;
  tourNoteUntil = 0;
  flyBots(racing && !def.tour ? def : null); // die Bots fliegen die Tour nicht (keine Zeit zu messen)
  if (racing) {
    route = createRace(def, lapGoals, START); // neu: Uhr auf 0, Bestzeit dieser Strecke
    ghostRun = createGhostRun(routeId, route);
    release(false);
    player = { ...START };
    prevPlayer = null;
    jumpWanted = false;
    watched = -1;
    watching = false;
    showMarks(goalMarks, route.target);
    showRace();
  } else {
    showMarks(goalMarks, null, goalTracker.reached);
    goalTracker.forget();
    showGoals();
  }
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyT' && !e.repeat && !paused && !menu?.open && !editor.open_) toggleRace();
});

// Faden als duenner Zylinder (Linien lassen sich in WebGL nicht dicker zeichnen): Hoehe 1 entlang y, je Bild gestreckt und gedreht
const WEB_RADIUS = 0.06; // m am Ziel (Florian: besser sichtbar)
const WEB_RADIUS_HAND = 0.008; // m an der Hand: dicht vor dem Auge waere er sonst ein riesiger Keil
const web = new THREE.Mesh(
  new THREE.CylinderGeometry(WEB_RADIUS, WEB_RADIUS_HAND, 1, 6).translate(0, 0.5, 0), // oben (Ziel) dick, unten (Hand) duenn
  new THREE.MeshBasicMaterial({ color: 0xffffff }), // Platzhalter, Aussehen entscheidet Florian spaeter
);
web.frustumCulled = false; // der Faden aendert sich jedes Bild, seine Huelle wird nicht nachgefuehrt
scene.add(web);
// Liegt das Seil um Hauskanten (?seil=b), folgen auf das erste Stueck (Hand bis Knick) gleich dicke Stuecke bis zum Treffer
const KNOT_PIECES = 6; // mehr Knicke werden nicht gezeichnet
function createPieces(radius, material) {
  const geometry = new THREE.CylinderGeometry(radius, radius, 1, 6).translate(0, 0.5, 0);
  return Array.from({ length: KNOT_PIECES }, () => {
    const piece = new THREE.Mesh(geometry, material);
    piece.frustumCulled = false;
    piece.visible = false;
    scene.add(piece);
    return piece;
  });
}
const webPieces = createPieces(WEB_RADIUS, web.material);
const pieceEnd = new THREE.Vector3();
function stretch(mesh, from, to) {
  mesh.position.copy(from);
  pieceEnd.set(to.x, to.y, to.z).sub(from);
  mesh.scale.set(1, pieceEnd.length(), 1);
  mesh.quaternion.setFromUnitVectors(UP, pieceEnd.normalize());
}
// first beginnt an der Hand (Position schon gesetzt); points = ropePath(rope) oder null
function drawThread(first, pieces, points) {
  first.visible = points !== null;
  if (points) stretch(first, first.position, points[0]);
  pieces.forEach((piece, i) => {
    piece.visible = points !== null && i + 1 < points.length;
    if (piece.visible) stretch(piece, new THREE.Vector3(points[i].x, points[i].y, points[i].z), points[i + 1]);
  });
}
// Leuchtender Mast: zeigt vor dem Klick, welchen Mast der automatische Anker nehmen wuerde
const marker = new THREE.Mesh(
  new THREE.BoxGeometry(1.2, 1.2, POLE_LENGTH + 0.4),
  new THREE.MeshBasicMaterial({ color: 0xffd23f }), // Platzhalter, Aussehen entscheidet Florian
);
marker.visible = false;
scene.add(marker);
const MARKER_EVERY = 100; // ms, die Suche prueft Verdeckung gegen alle Gebaeude, daher nicht jedes Bild
let markerAt = 0;
function updateMarker(now) {
  if (!AUTO_ANCHOR || now - markerAt < MARKER_EVERY) return;
  markerAt = now;
  const d = camera.getWorldDirection(new THREE.Vector3());
  const hit = autoPole({ x: camera.position.x, y: camera.position.y, z: camera.position.z }, { x: d.x, y: d.y, z: d.z }, buildings, poles);
  marker.visible = hit !== null;
  if (!hit) return;
  const p = hit.target;
  marker.position.set(p.x - (p.dx * POLE_LENGTH) / 2, p.y, p.z - (p.dz * POLE_LENGTH) / 2);
  marker.rotation.y = p.dx === 0 ? 0 : Math.PI / 2;
}
const HAND_BELOW_EYE = 0.4; // m, der Faden beginnt etwas unter dem Auge, sonst sieht man ihn nicht
const UP = new THREE.Vector3(0, 1, 0);

// Bots: je eine Netzschwinger-Figur mit eigenem Design (?figur= setzt eins fuer alle) und Faden in seiner Erkennungsfarbe,
// dazu eine Tafel oben rechts: Versuche, beste Ziele und wann jeder zum ersten Mal wie viele Ziele geschafft hat
const botStyle = (i) => (params.has('figur') ? figureStyleFromUrl() : BOT_STYLES[i % BOT_STYLES.length]);
const botHud = document.createElement('div');
botHud.style.cssText = 'position:fixed;top:8px;right:8px;padding:4px 8px;font:13px monospace;color:#fff;white-space:pre;'
  + 'background:rgba(0,0,0,0.5);border-radius:4px;pointer-events:none;';
botHud.hidden = !BOT;
document.body.appendChild(botHud);
let hudAt = 0;
const botLooks = ghosts.map((g, i) => {
  const body = createFigure(botStyle(i));
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: styleMark(botStyle(i)) }));
  line.frustumCulled = false;
  scene.add(body, line);
  return { body, line, pieces: createPieces(0.05, line.material) };
});
const BOT_HIDE_NEAR = 8; // m um den Start, in denen Bots unsichtbar bleiben
const FOLLOW_BACK = 8; // m hinter dem Bot
const FOLLOW_UP = 3; // m ueber ihm
const followDir = new THREE.Vector3(1, 0, 0);
const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function botBoard() {
  return ghosts.map(({ bot }, i) => {
    const times = bot.reachedAt.map(clockText).join(' ') || '-';
    const best = crew ? `${bot.reachedAt.length}/${crew.route.stops.length}` : `${bot.bestGoals}/${goals.length}`;
    return `${watched === i ? '>' : ' '}<span style="color:${styleMark(botStyle(i))}">■</span> Bot ${i + 1}: Versuch ${bot.tries} · bester ${best} · Ziele nach ${times}`;
  }).concat(` B: zuschauen · ${crew ? `${crew.route.name} · ` : ''}${clockText(ghosts[0]?.bot.time ?? 0)} gelernt`).join('\n'); // Zeilen der Tafel (white-space: pre)
}

function drawBot(i, state) {
  const { bot } = ghosts[i];
  const { body, line, pieces } = botLooks[i];
  const points = bot.rope && ropePath(bot.rope);
  poseFigure(body, state, points && points[0]);
  // Am Start nicht vor der eigenen Nase (Task 42): erst zeichnen, wenn der Bot ein Stueck weg ist, ausser man schaut ihm zu
  body.visible = watched === i || Math.hypot(state.x - START.x, state.y - START.y, state.z - START.z) > BOT_HIDE_NEAR;
  if (points) line.position.set(state.x, state.y + 1.4, state.z);
  drawThread(line, pieces, points);
  if (watched !== i) return;
  // Kamera hinter dem Bot in seiner Flugrichtung, sanft nachgefuehrt
  const h = Math.hypot(state.vx, state.vz);
  if (h > 1) followDir.set(state.vx / h, 0, state.vz / h);
  const want = new THREE.Vector3(state.x, state.y + FOLLOW_UP, state.z).addScaledVector(followDir, -FOLLOW_BACK);
  if (camera.position.distanceTo(want) > 60) camera.position.copy(want); // beim Umschalten direkt hin
  else camera.position.lerp(want, 0.15);
  camera.lookAt(state.x, state.y + 1, state.z);
}

// Eigene Figur (Task 39): sichtbar in der Hinter-Sicht (Taste V), traegt den gespeicherten Avatar
let ownBody = null;
function rebuildOwnBody() {
  if (ownBody) scene.remove(ownBody);
  ownBody = createFigure(loadAvatar());
  ownBody.visible = false;
  scene.add(ownBody);
}
rebuildOwnBody();
let behind = false; // Hinter-Sicht an?
let fixedView = null; // feste Kamera fuer Screenshots (Testzugang freeze)
window.addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat) behind = !behind; });
const lookDir = new THREE.Vector3();
function drawOwnBody(shown) {
  ownBody.visible = behind && !watching;
  if (!ownBody.visible) return;
  poseFigure(ownBody, shown, rope && ropePath(rope)[0]);
  camera.getWorldDirection(lookDir);
  const c = followCamera(shown, lookDir, near(shown.x, shown.z, 12));
  camera.position.set(c.x, c.y, c.z);
}

// Geist der Bestzeit: dieselbe Figur wie die eigene Form, durchscheinend hellcyan, ohne Schatten und ohne Kollision
const GHOST_HIDE_NEAR = 5; // m um die Kamera: der Geist verstellt nie den Blick (am Start steht er in einem selbst)
const ghostBody = createFigure();
const ghostMaterial = new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: 0.5, depthWrite: false });
ghostBody.traverse((o) => { if (o.isMesh) { o.material = ghostMaterial; o.castShadow = false; } });
ghostBody.visible = false;
scene.add(ghostBody);
// lag: s, um die das gezeichnete Bild dem letzten Physikschritt nachlaeuft (wie bei between)
function drawGhost(lag) {
  const pose = racing && !route.done && !route.tour ? ghostPose(ghostRun.ghost, Math.max(0, route.time - lag)) : null;
  ghostBody.visible = pose !== null && camera.position.distanceTo(pose) > GHOST_HIDE_NEAR;
  if (ghostBody.visible) poseFigure(ghostBody, pose, null);
}

function drawWeb() {
  const points = rope && ropePath(rope);
  if (points) {
    if ((behind && !watching) || fixedView) web.position.set(player.x, player.y + 1.4, player.z); // an der Hand der Figur
    else web.position.set(camera.position.x, camera.position.y - HAND_BELOW_EYE, camera.position.z);
  }
  drawThread(web, webPieces, points);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  comic.setSize(window.innerWidth, window.innerHeight);
});

window.netzschwinger.readyMs = Math.round(performance.now()); // Startzeit bis hier, ab Seitenaufruf (scripts/perf.mjs)
const clock = new THREE.Clock();
let pending = 0; // noch nicht gerechnete Zeit in s
const MIN_FRAME = 1000 / 60 - 1; // ms: hoechstens 60 Bilder je Sekunde, auch auf 120-Hz-Bildschirmen
let lastFrame = 0;
const measure = createFps();
renderer.setAnimationLoop((now) => {
  if (now - lastFrame < MIN_FRAME) return;
  lastFrame = now;
  measure(frame);
});

// Gezeichnet wird zwischen den letzten beiden Physikschritten, passend zum Zeitpunkt des Bildes: Je Bild fallen mal 1, mal 2,
// mal 3 Schritte an, ohne Zwischenstellung sprang die Figur ungleichmaessig weiter (Florian: das Bild ruckelt)
let prevPlayer = null;
let prevBots = [];
const TELEPORT = 20; // m: weiter auseinander (Neustart) wird nicht dazwischen gezeichnet
function between(a, b, t) {
  if (!a || Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > TELEPORT) return b;
  return { ...b, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

function frame() {
  const dt = Math.min(clock.getDelta(), MAX_DT); // auch in der Pause abfragen, sonst kaeme sie danach als Sprung nach
  if (!paused) pending += dt;
  const input = readInput();
  while (pending >= PHYSICS_DT) {
    if (rope && reelLeft < 1) {
      const f = Math.max(reelLeft, REEL_STEP ** (PHYSICS_DT / REEL_TIME));
      ({ state: player, rope } = reelIn(near(player.x, player.z, NEAR), player, rope, f));
      reelLeft /= f;
    }
    prevPlayer = player;
    prevBots = ghosts.map((g) => g.bot.state);
    if (!menu?.open) for (const g of ghosts) g.step(PHYSICS_DT); // Bots legen erst nach „Spielen“ los (Task 42)
    if (!watching) { // beim Zuschauen wartet die eigene Figur
      if (jumpWanted) { player = jump(player, near(player.x, player.z, NEAR)); jumpWanted = false; }
      if (rope) rope = takeUp(player, rope); // lockeres Seil nachgreifen
      if (TUNE.flow && !standing(near(player.x, player.z, NEAR), player)) ({ state: player, rope } = turn(player, rope, input.right, PHYSICS_DT, TUNE.carry));
      player = update(player, input, PHYSICS_DT, near(player.x, player.z, NEAR), START, rope, TUNE);
      if (player.restarted || player.cut) release(false); // cut: Seil durchs Haus (?schweben=b)
      if (TUNE.seil === 'b' && rope) ({ state: player, rope } = wrapStep(near, prevPlayer, player, rope));
      if (player.restarted) recorder.event('restart');
      recorder.step(player, input, Math.asin(camera.getWorldDirection(recLook).y), rope);
      if (racing) {
        const targetChanged = route.step(player, PHYSICS_DT);
        ghostRun.step(player);
        if (targetChanged) {
          showMarks(goalMarks, route.target);
          if (route.tour && !player.restarted) { tourNote = `✔ ${stopLabel(routeDef.stops[route.passed - 1])}`; tourNoteUntil = performance.now() + 4000; }
          if (route.done) { sound.finish(); if (!route.tour) openRift(); }
          else if (!player.restarted) sound.goal(); // step meldet auch das Zuruecksetzen beim Neustart
        }
      } else for (const i of goalTracker.check(player)) { markReached(goalMarks, i); showGoals(goals[i].name); sound.goal(); }
      if (!racing) for (const i of freeTracker.check(player)) { markReached(goalMarks, goals.length + i); showGoals(FREE_RINGS[i].name); sound.goal(); }
      if (riftGate.step(player) && riftState.open) switchWorld();
    }
    pending -= PHYSICS_DT;
  }
  const t = pending / PHYSICS_DT; // Anteil bis zum naechsten Schritt
  const shown = between(prevPlayer, player, t);
  if (!watching) camera.position.set(shown.x, shown.y + EYE_HEIGHT, shown.z);
  drawOwnBody(shown); // Hinter-Sicht: Kamera hinter die Figur
  if (fixedView) {
    camera.position.set(...fixedView.from);
    camera.lookAt(...fixedView.to);
    ownBody.visible = true;
    poseFigure(ownBody, player, rope && ropePath(rope)[0]);
  }
  ghosts.forEach((g, i) => drawBot(i, between(prevBots[i], g.bot.state, t)));
  if (BOT && performance.now() - hudAt > 250) { hudAt = performance.now(); botHud.innerHTML = botBoard(); } // nur eigene Zahlen und Farben, kein fremder Text
  sky.position.copy(camera.position);
  if (followSun(sun, camera.position)) renderer.shadowMap.needsUpdate = true;
  updateOrtho(camera.position); // scharfe Luftbilder nur in der Naehe
  const pixelAngle = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / renderer.domElement.height;
  updateDetail(city, camera.position, FULL_DETAIL ? Infinity : detailDistance(pixelAngle));
  drawGhost((1 - t) * PHYSICS_DT);
  drawWeb();
  if (racing) showRace(); // Uhr
  showWay(shown);
  // Wind nach dem Tempo dessen, dem die Kamera folgt; still in Pause, Menue und Editor
  const flying = watching ? ghosts[watched].bot.state : player;
  sound.world(comic.on ? 'comic' : 'ny');
  sound.wind(paused || menu?.open || editor.open_ ? 0 : Math.hypot(flying.vx, flying.vy, flying.vz));
  updateMarker(performance.now());
  riftLook.update(camera, performance.now() / 1000);
  if (riftNoteUntil && performance.now() > riftNoteUntil) { riftNote.style.display = 'none'; riftNoteUntil = 0; }
  comic.render(scene, camera);
}
