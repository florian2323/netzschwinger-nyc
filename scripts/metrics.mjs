// Kennzahlen des Agenten-Systems fuer das Dashboard (public/dashboard/) und docs/tokens.md.
// Aufruf: npm run metrics   (laeuft auch am Ende jeder Claude-Code-Sitzung, siehe .claude/settings.json)
// Quellen:
// - Sitzungsprotokolle unter ~/.claude/projects: Tokens, Antworten, Werkzeugaufrufe, Eingaben von Florian, Hilfsagenten.
//   Eine Sitzung zaehlt, wenn sie mindestens einmal im Projektordner gearbeitet hat.
// - Git: Commits je Tag; je Commit Zahl der Tests, Directives, Learnings und Skripte (Wachstum des Systems).
// - TASKS.md: erledigte Tasks mit Datum.
// Sitzungen werden in public/dashboard/metrics.json zusammengefuehrt, nie ueberschrieben:
// so ergaenzen sich mehrere Rechner (jeder sieht nur seine eigenen Protokolle).
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(homedir(), '.claude', 'projects');
const PROJECT = /[\\/](netzschwinger-nyc|spyderman-nyc)([\\/]|$)/; // alter Name bis 2026-11-30
const OUT = 'public/dashboard/metrics.json';
const KINDS = ['input', 'cacheWrite', 'cacheRead', 'output'];

const jsonl = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.jsonl')).map((f) => join(dir, f)) : []);
const entries = (file) => readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 });

// Eingabe von Florian: Nutzernachricht mit eigenem Text (keine Werkzeugantwort, kein reiner Systemhinweis)
function isHumanPrompt(e) {
  if (e.type !== 'user' || e.isMeta || e.isSidechain) return false;
  const parts = typeof e.message?.content === 'string' ? [{ type: 'text', text: e.message.content }] : e.message?.content ?? [];
  if (parts.some((p) => p.type === 'tool_result')) return false;
  return parts.some((p) => p.type === 'text' && p.text.replace(/<([a-z_-]+)[^>]*>[\s\S]*?<\/\1>/g, '').trim().length > 0);
}

function readSession(file, dir) {
  const list = entries(file);
  if (!list.some((e) => typeof e.cwd === 'string' && PROJECT.test(e.cwd))) return null;
  const id = file.slice(-42, -6);
  const answers = new Map();
  const tools = {};
  const count = (l) => {
    for (const e of l) {
      if (e.type !== 'assistant' || !e.message?.usage) continue;
      answers.set(e.message.id ?? e.uuid, e.message); // beim Streamen mehrfach im Protokoll, die ID zaehlt einmal
    }
  };
  count(list);
  const subs = jsonl(join(dir, id, 'subagents'));
  for (const sub of subs) count(entries(sub));
  const tokens = Object.fromEntries(KINDS.map((k) => [k, 0]));
  const models = new Set();
  for (const m of answers.values()) {
    const u = m.usage;
    tokens.input += u.input_tokens ?? 0;
    tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
    tokens.cacheRead += u.cache_read_input_tokens ?? 0;
    tokens.output += u.output_tokens ?? 0;
    if (m.model && !m.model.startsWith('<')) models.add(m.model);
    for (const c of m.content ?? []) if (c.type === 'tool_use') tools[c.name] = (tools[c.name] ?? 0) + 1;
  }
  const times = list.map((e) => e.timestamp).filter(Boolean).sort();
  return {
    id, start: times[0], end: times.at(-1), models: [...models], answers: answers.size,
    toolCalls: Object.values(tools).reduce((a, b) => a + b, 0), tools, prompts: list.filter(isHumanPrompt).length,
    subagents: subs.length, tokens,
  };
}

function localSessions() {
  const found = [];
  for (const dir of readdirSync(ROOT).map((d) => join(ROOT, d)).filter((d) => statSync(d).isDirectory())) {
    for (const file of jsonl(dir)) {
      const s = readSession(file, dir);
      if (s) found.push(s);
    }
  }
  return found;
}

// Wachstum je Commit: Tests (it-Aufrufe), Directives, Learnings (Spiegelstriche unter "## Learnings"), Skripte
// Bereits ausgewertete Commits kommen aus dem gespeicherten Stand (ein Commit aendert sich nicht mehr).
function history(known) {
  const done = new Map(known.map((h) => [h.hash, h]));
  const commits = git('log', '--reverse', '--format=%H %cI').trim().split('\n').map((l) => l.split(' '));
  return commits.map(([hash, date]) => {
    if (done.has(hash.slice(0, 7))) return done.get(hash.slice(0, 7));
    const files = git('ls-tree', '-r', '--name-only', hash).split('\n');
    const show = (f) => git('show', `${hash}:${f}`);
    const tests = files.filter((f) => /^tests\/.*\.test\.js$/.test(f)).reduce((n, f) => n + (show(f).match(/^\s*it\(/gm) ?? []).length, 0);
    const directives = files.filter((f) => /^directives\/.*\.md$/.test(f));
    const learnings = directives.reduce((n, f) => {
      const part = show(f).split(/^## Learnings\s*$/m)[1] ?? '';
      return n + (part.split(/^## /m)[0].match(/^- /gm) ?? []).length;
    }, 0);
    const scripts = files.filter((f) => /^scripts\/.*\.mjs$/.test(f)).length;
    return { hash: hash.slice(0, 7), date, tests, directives: directives.length, learnings, scripts };
  });
}

function tasksDone() {
  const text = readFileSync('TASKS.md', 'utf8');
  return [...text.matchAll(/^- \[x\] \*\*(\d+)\. ([^*]+?):?\*\*:? \((\d{4}-\d{2}-\d{2})/gm)].map((m) => ({ nr: Number(m[1]), title: m[2].replace(/:$/, ''), date: m[3] }));
}

function problems() {
  const text = readFileSync('PROBLEME.md', 'utf8');
  const status = [...text.matchAll(/^- \*\*Status:\*\* (\w+)/gm)].map((m) => m[1]);
  return { total: status.length, open: status.filter((s) => s === 'offen').length };
}

const fmt = (n) => n.toLocaleString('de-DE');

function tokensMarkdown(sessions) {
  const total = Object.fromEntries(KINDS.map((k) => [k, sessions.reduce((a, s) => a + s.tokens[k], 0)]));
  const time = (iso) => iso?.slice(11, 16) ?? '?';
  return `# Tokenverbrauch

Erzeugt von \`npm run metrics\` (scripts/metrics.mjs) aus \`${OUT}\`. Nicht von Hand bearbeiten. Grafisch: \`public/dashboard/\`.

Eine Sitzung zählt, wenn sie mindestens einmal im Projektordner gearbeitet hat; Hilfsagenten zählen zu ihrer Sitzung.
Die vier Arten kosten sehr unterschiedlich viel, deshalb gibt es keine Gesamtsumme über alle Arten.
Zeiten in UTC.

| Tag | Zeit | Sitzung | Modell | Antworten | Eingabe | Cache schreiben | Cache lesen | Ausgabe |
|---|---|---|---|---:|---:|---:|---:|---:|
${sessions.map((s) => `| ${s.start?.slice(0, 10)} | ${time(s.start)}–${time(s.end)} | \`${s.id.slice(0, 8)}\` | ${s.models.join(', ')} | ${s.answers} | ${KINDS.map((k) => fmt(s.tokens[k])).join(' | ')} |`).join('\n')}
| **Summe** | | | | **${sessions.reduce((a, s) => a + s.answers, 0)}** | **${KINDS.map((k) => fmt(total[k])).join('** | **')}** |

## Lücken
- Chats auf claude.ai sind nicht enthalten.
- Sitzungen eines Rechners kommen erst dazu, wenn dort \`npm run metrics\` lief und das Ergebnis committet ist.
`;
}

const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { sessions: [] };
const merged = new Map(previous.sessions.map((s) => [s.id, s]));
const local = localSessions();
for (const s of local) merged.set(s.id, s); // eigene Protokolle sind aktueller als der gespeicherte Stand
const sessions = [...merged.values()].sort((a, b) => (a.start < b.start ? -1 : 1));

const metrics = { generated: new Date().toISOString(), sessions, history: history(previous.history ?? []), tasks: tasksDone(), problems: problems() };
mkdirSync('public/dashboard', { recursive: true });
writeFileSync(OUT, `${JSON.stringify(metrics, null, 1)}\n`);
writeFileSync('docs/tokens.md', tokensMarkdown(sessions));
console.log(`${OUT}: ${sessions.length} Sitzungen (${local.length} von diesem Rechner), ${metrics.history.length} Commits, ${metrics.tasks.length} erledigte Tasks`);
