// Skizze des unsichtbaren Kissens: Grundrisse eines echten Haeuserblocks von oben, Polster eingezeichnet, Flugbahnen
// mit dem echten Spielcode (src/player/movement.js, ohne Schwerkraft und Seil) zum Anklicken.
// Aufruf: node scripts/kissen-skizze.mjs [x] [z] [breite] [tiefe]  ->  docs/ansicht/kissen-skizze.html (eine Datei, ohne Server)
import { readFileSync, writeFileSync } from 'node:fs';

const [cx = -154, cz = 1633, w = 320, d = 220] = process.argv.slice(2).map(Number);
const all = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
const pad = 20; // m: Quader knapp ausserhalb zaehlen fuer die Flugbahnen mit
const boxes = all
  .filter((b) => Math.abs(b.x - cx) <= w / 2 + b.width / 2 + pad && Math.abs(b.z - cz) <= d / 2 + b.depth / 2 + pad)
  .map(({ id, x, z, width, depth, height, base }) => ({ id, x, z, width, depth, height, ...(base ? { base } : {}) }));

// Spielcode als ein Skript: Module einzeln einpacken, damit sich gleichnamige Funktionen nicht stoeren
const src = (p) => readFileSync(p, 'utf8').replace(/^import .*$/gm, '');
const names = (code) => [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
const wrap = (code) => `(() => {\n${code.replace(/^export /gm, '')}\nreturn { ${names(code).join(', ')} };\n})()`;
const gravity = src('src/physics/gravity.js');
const rope = src('src/physics/rope.js');
const movement = src('src/player/movement.js');
const engine = `
const GRAV = ${wrap(gravity)};
const G = GRAV.G;
const gravityStep = GRAV.step;
const ROPE = ${wrap(rope)};
const { constrain, reel, swingPush } = ROPE;
const MOVE = ${wrap(movement)};`;

const page = readFileSync('scripts/kissen-skizze.html', 'utf8')
  .replace('/*DATA*/', () => `const VIEW = ${JSON.stringify({ cx, cz, w, d })};\nconst BOXES = ${JSON.stringify(boxes)};`)
  .replace('/*ENGINE*/', () => engine);
writeFileSync('docs/ansicht/kissen-skizze.html', page);
console.log(`docs/ansicht/kissen-skizze.html: ${boxes.length} Quader um (${cx}, ${cz}), ${w} x ${d} m`);
