// Leistung an festen Stellen: Zeichenaufrufe, Dreiecke und Renderzeit je Bild, einmal mit allen Details und einmal schlicht
// (?wahrzeichen=a&bruecke=a&bot=aus). Die Renderzeit stammt aus Chrome ohne Fenster (Software-Grafik) und taugt nur zum
// Vergleich untereinander; Zeichenaufrufe und Dreiecke sind auf jedem Rechner gleich.
// Aufruf: node scripts/perf.mjs   (schreibt die Tabelle auf die Konsole)
import { execFileSync } from 'node:child_process';

const SPOTS = {
  Start: [1, 443, -1, 250, 443, 250],
  Midtown: [250, 260, 250, -50, 120, -500],
  'Brooklyn Bridge': [1400, 55, 4640, 1286, 55, 4522],
  'Flug über niedrigen Häusern': [-247, 114, 198, -247, 107, 183], // wie 184-nachher-nah.png
};
const VARIANTS = { 'mit Details': 'menu=aus', schlicht: 'menu=aus&wahrzeichen=a&bruecke=a&bot=aus' };

const rows = [];
for (const [variant, query] of Object.entries(VARIANTS)) {
  const expr = `JSON.stringify(Object.fromEntries(Object.entries(${JSON.stringify(SPOTS)}).map(([k, v]) => [k, window.netzschwinger.stats(...v)])))`;
  const out = execFileSync('node', ['scripts/browser-check.mjs', 'dist/perf.png', '--query', query, '--eval', expr], { encoding: 'utf8' });
  const line = out.split('\n').find((l) => l.startsWith('--eval: '));
  const data = JSON.parse(JSON.parse(line.slice(8)));
  for (const [spot, s] of Object.entries(data)) rows.push({ variant, spot, ...s });
}
console.log('| Stelle | Variante | Zeichenaufrufe | Dreiecke | Renderzeit (Software) ms |');
console.log('|---|---|---:|---:|---:|');
for (const r of rows) console.log(`| ${r.spot} | ${r.variant} | ${r.calls} | ${r.triangles.toLocaleString('de-DE')} | ${r.ms} |`);
