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

// Listenpreise in US-Dollar je Million Tokens (Stand 2026-11, aus der claude-api-Referenz).
// Cache schreiben: 1,25x Eingabe bei 5 Minuten Lebensdauer, 2x bei 1 Stunde (Claude Code nutzt meist 1 Stunde).
const PRICES = {
  'claude-opus-5-5': { input: 4, cacheRead: 0.2, output: 20 },
  'claude-sonnet-5-5': { input: 2, cacheRead: 0.1, output: 10 },
  'claude-haiku-5-5': { input: 0.1, cacheRead: 0.01, output: 0.5 },
  'claude-fable-5-1': { input: 10, cacheRead: 0.25, output: 50 },
  'claude-fable-5-2': { input: 8, cacheRead: 0.2, output: 40 },
};
export function cost(model, t) {
  const p = PRICES[model];
  if (!p) return null;
  const w5 = t.cacheWrite5m ?? 0;
  const w1 = t.cacheWrite1h ?? (t.cacheWrite ?? 0) - w5; // ohne Aufschluesselung: 1 Stunde angenommen
  return (t.input * p.input + w5 * p.input * 1.25 + w1 * p.input * 2 + t.cacheRead * p.cacheRead + t.output * p.output) / 1e6;
}

// Pruefung im Werkzeugaufruf erkannt (npm run check, npm test, vitest, Gebaeude- oder Browserpruefung)
const CHECK = /npm (run )?(check|test)\b|vitest run|check-buildings\.mjs|browser-check\.mjs/;
const RED = /\b\d+ failed\b|FAIL\b|\d+ Fehler\b|Konsolenfehler \(|Exit code [1-9]/;

function readSession(file, dir) {
  const list = entries(file);
  if (!list.some((e) => typeof e.cwd === 'string' && PROJECT.test(e.cwd))) return null;
  const id = file.slice(-42, -6);
  const answers = new Map();
  const toolUses = new Map();
  const results = new Map();
  const count = (l) => {
    for (const e of l) {
      for (const c of Array.isArray(e.message?.content) ? e.message.content : []) {
        if (e.type === 'assistant' && c.type === 'tool_use') toolUses.set(c.id, c); // beim Streamen eine Zeile je Block
        if (e.type === 'user' && c.type === 'tool_result') results.set(c.tool_use_id, c);
      }
      if (e.type === 'assistant' && e.message?.usage) answers.set(e.message.id ?? e.uuid, e.message); // die ID zaehlt einmal
    }
  };
  count(list);
  const subs = jsonl(join(dir, id, 'subagents'));
  for (const sub of subs) count(entries(sub));

  const empty = () => ({ answers: 0, input: 0, cacheWrite: 0, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 0 });
  const byModel = {};
  for (const m of answers.values()) {
    if (!m.model || m.model.startsWith('<')) continue;
    const u = m.usage;
    const t = (byModel[m.model] ??= empty());
    t.answers += 1;
    t.input += u.input_tokens ?? 0;
    t.cacheWrite += u.cache_creation_input_tokens ?? 0;
    t.cacheWrite5m += u.cache_creation?.ephemeral_5m_input_tokens ?? 0;
    t.cacheWrite1h += u.cache_creation?.ephemeral_1h_input_tokens ?? (u.cache_creation ? 0 : u.cache_creation_input_tokens ?? 0);
    t.cacheRead += u.cache_read_input_tokens ?? 0;
    t.output += u.output_tokens ?? 0;
  }
  const tokens = Object.fromEntries(KINDS.map((k) => [k, Object.values(byModel).reduce((a, t) => a + t[k], 0)]));

  const tools = {};
  const checks = { runs: 0, green: 0 };
  for (const c of toolUses.values()) {
    tools[c.name] = (tools[c.name] ?? 0) + 1;
    if (c.name !== 'Bash' || !CHECK.test(c.input?.command ?? '')) continue;
    const res = results.get(c.id);
    if (!res) continue;
    const text = typeof res.content === 'string' ? res.content : (res.content ?? []).map((x) => x.text ?? '').join('\n');
    checks.runs += 1;
    if (!res.is_error && !RED.test(text)) checks.green += 1;
  }
  const costs = Object.entries(byModel).map(([model, t]) => cost(model, t));
  const times = list.map((e) => e.timestamp).filter(Boolean).sort();
  return {
    id, start: times[0], end: times.at(-1), models: Object.keys(byModel), answers: answers.size,
    toolCalls: toolUses.size, tools, prompts: list.filter(isHumanPrompt).length, subagents: subs.length,
    tokens, byModel, checks, costUsd: costs.every((c) => c !== null) ? costs.reduce((a, b) => a + b, 0) : null,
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

// Probleme je Eintrag: Art (Infra, Regel, Daten, Geschmack), Status, Task. Wiederholt = derselbe Task hatte schon einen Eintrag.
function problems() {
  const text = readFileSync('PROBLEME.md', 'utf8');
  const list = text.split(/^## /m).slice(1).filter((b) => /^\d{4}-\d{2}-\d{2}/.test(b)).map((b) => ({
    date: b.slice(0, 10),
    task: /Task (\d+)/.exec(b.split('\n')[0])?.[1] ?? null,
    kinds: (/\*\*Art:\*\* ([^\n]+)/.exec(b)?.[1] ?? '').match(/Infra|Regel|Daten|Geschmack/g) ?? [],
    status: /\*\*Status:\*\* (\w+)/.exec(b)?.[1] ?? 'offen',
  }));
  const seen = new Set();
  let repeated = 0;
  for (const p of list) {
    if (p.task && seen.has(p.task)) repeated += 1;
    if (p.task) seen.add(p.task);
  }
  return { total: list.length, open: list.filter((p) => p.status === 'offen').length, repeated, list };
}

// Nacharbeit: Commits, die laut Nachricht etwas reparieren (Heuristik ueber die erste Zeile)
const FIX = /\b(fix|fixes|behoben|behebt|repariert|korrigiert|Korrektur|Fehler)\b/i;
function commits() {
  return git('log', '--reverse', '--format=%h%x09%cI%x09%s').trim().split('\n').map((l) => {
    const [hash, date, subject] = l.split('\t');
    return { hash, date, subject, fix: FIX.test(subject) };
  });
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
for (const s of sessions) if (s.costUsd === undefined) s.costUsd = s.models.length === 1 ? cost(s.models[0], s.tokens) : null; // aeltere Eintraege ohne Aufschluesselung

const metrics = { generated: new Date().toISOString(), prices: PRICES, sessions, history: history(previous.history ?? []), commits: commits(), tasks: tasksDone(), problems: problems() };
mkdirSync('public/dashboard', { recursive: true });
writeFileSync(OUT, `${JSON.stringify(metrics, null, 1)}\n`);
writeFileSync('docs/tokens.md', tokensMarkdown(sessions));
console.log(`${OUT}: ${sessions.length} Sitzungen (${local.length} von diesem Rechner), ${metrics.history.length} Commits, ${metrics.tasks.length} erledigte Tasks`);
