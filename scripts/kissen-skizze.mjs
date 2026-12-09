// Skizze des unsichtbaren Kissens: Grundrisse eines echten Haeuserblocks von oben, Polster eingezeichnet, Flugbahnen
// mit dem echten Spielcode (src/player/movement.js, ohne Schwerkraft und Seil) zum Anklicken.
// Aufruf: node scripts/kissen-skizze.mjs [x] [z] [breite] [tiefe] [flughoehe] [name]  ->  docs/ansicht/<name>.html
// (eine Datei, ohne Server; name ohne Angabe: kissen-skizze)
import { readFileSync, writeFileSync } from 'node:fs';

const [cx = -190, cz = 1690, w = 320, d = 220, h = 15] = process.argv.slice(2, 7).map(Number);
const out = `docs/ansicht/${process.argv[7] ?? 'kissen-skizze'}.html`;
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
  .replace('/*ENGINE*/', () => engine)
  .replace('id="h" type="range" min="1" max="120" value="15"', `id="h" type="range" min="1" max="120" value="${h}"`);
writeFileSync(out, page);
console.log(`${out}: ${boxes.length} Quader um (${cx}, ${cz}), ${w} x ${d} m`);
