// Tokenverbrauch je Claude-Code-Sitzung dieses Projekts nach docs/tokens.md.
// Aufruf: npm run tokens
// Eine Sitzung zaehlt, wenn sie mindestens einmal im Projektordner gearbeitet hat (Feld cwd im Protokoll).
// Hilfsagenten (Unterordner <sitzung>/subagents) werden ihrer Sitzung zugerechnet.
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(homedir(), '.claude', 'projects');
const PROJECT = /[\\/](netzschwinger-nyc|spyderman-nyc)([\\/]|$)/; // alter Name bis 2026-11-30
const KINDS = ['input', 'cacheWrite', 'cacheRead', 'output'];

const jsonl = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.jsonl')).map((f) => join(dir, f)) : []);
const entries = (file) => readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });

function usage(list, into) {
  for (const e of list) {
    if (e.type !== 'assistant' || !e.message?.usage) continue;
    // Eine Antwort steht beim Streamen mehrfach im Protokoll; die Nachrichten-ID zaehlt einmal
    into.answers.set(e.message.id ?? e.uuid, { u: e.message.usage, model: e.message.model });
  }
}

const sessions = [];
for (const dir of readdirSync(ROOT).map((d) => join(ROOT, d)).filter((d) => statSync(d).isDirectory())) {
  for (const file of jsonl(dir)) {
    const list = entries(file);
    if (!list.some((e) => typeof e.cwd === 'string' && PROJECT.test(e.cwd))) continue;
    const id = file.slice(-42, -6);
    const s = { id, answers: new Map(), times: list.map((e) => e.timestamp).filter(Boolean).sort() };
    usage(list, s);
    for (const sub of jsonl(join(dir, id, 'subagents'))) usage(entries(sub), s);
    sessions.push(s);
  }
}
sessions.sort((a, b) => (a.times[0] < b.times[0] ? -1 : 1));

const sum = () => Object.fromEntries(KINDS.map((k) => [k, 0]));
const total = sum();
const rows = sessions.map((s) => {
  const t = sum();
  const models = new Set();
  for (const { u, model } of s.answers.values()) {
    t.input += u.input_tokens ?? 0;
    t.cacheWrite += u.cache_creation_input_tokens ?? 0;
    t.cacheRead += u.cache_read_input_tokens ?? 0;
    t.output += u.output_tokens ?? 0;
    if (model && !model.startsWith('<')) models.add(model);
  }
  for (const k of KINDS) total[k] += t[k];
  const day = s.times[0]?.slice(0, 10) ?? '?';
  const time = (iso) => iso?.slice(11, 16) ?? '?';
  return { s, t, models, line: `| ${day} | ${time(s.times[0])}–${time(s.times.at(-1))} | \`${s.id.slice(0, 8)}\` | ${[...models].join(', ')} | ${s.answers.size} | ${KINDS.map((k) => fmt(t[k])).join(' | ')} |` };
});

function fmt(n) { return n.toLocaleString('de-DE'); }

const md = `# Tokenverbrauch

Erzeugt von \`npm run tokens\` (scripts/tokens.mjs) am ${new Date().toISOString().slice(0, 10)}. Nicht von Hand bearbeiten.

Eine Sitzung zählt, wenn sie mindestens einmal im Projektordner gearbeitet hat; Hilfsagenten zählen zu ihrer Sitzung.
Die vier Arten kosten sehr unterschiedlich viel, deshalb gibt es keine Gesamtsumme über alle Arten.
Zeiten in UTC.

| Tag | Zeit | Sitzung | Modell | Antworten | Eingabe | Cache schreiben | Cache lesen | Ausgabe |
|---|---|---|---|---:|---:|---:|---:|---:|
${rows.map((r) => r.line).join('\n')}
| **Summe** | | | | **${rows.reduce((a, r) => a + r.s.answers.size, 0)}** | **${KINDS.map((k) => fmt(total[k])).join('** | **')}** |

## Lücken
- Chats auf claude.ai und Sitzungen auf anderen Rechnern sind nicht enthalten.
- Sitzungen, die nie im Projektordner gearbeitet haben, fehlen, auch wenn sie über das Projekt gesprochen haben.
`;

mkdirSync('docs', { recursive: true });
writeFileSync('docs/tokens.md', md);
console.log(`docs/tokens.md: ${sessions.length} Sitzungen`);
for (const r of rows) console.log(`  ${r.s.id.slice(0, 8)}  Antworten ${r.s.answers.size}  Ausgabe ${fmt(r.t.output)}  Cache lesen ${fmt(r.t.cacheRead)}`);
