# Task 133: Strecken-Wissen im Browser (2026-12-07)

Chrome ohne Fenster, zwei Seitenaufrufe je Strecke, 3 Bots, Zufall ohne festen Startwert. Erster Aufruf: `learn(5)` wiederholt, bis ein Bot alle Ziele hat, höchstens 600 Versuche (alle Bots zusammen). Zweiter Aufruf: neu laden, erster Flug jedes Bots.

| Strecke | Sitzung 1: simulierte Sekunden / Versuche | höchste Zielzahl | gespeicherte Abschnitte | gleicher Stand nach Neuladen | Ziele im 1. Flug (3 Bots) |
|---|---|---|---|---|---|
| kurz | 1040 / 36 | 2/2 | 2 | ja | 2, 2, 2 |
| midtown | 15390 / 451 | 4/4 | 4 | ja | 4, 4, 4 |
| downtown, Lauf 1 | 68975 / 601 | 2/3 | 7 | ja | 2, 2, 2 |
| downtown, Lauf 2 | 44720 / 507 | 3/3 | 14 | ja | 3, 3, 3 |
| downtown, Lauf 3 | 6000 / 601 | 1/3 | 1 | ja | 1, 1, 1 |

Keine Konsolenfehler.

- Das Aufbewahren funktioniert: in allen fünf Läufen derselbe Stand aus `localStorage`, und der erste Flug erreicht so viele Ziele wie die erste Sitzung.
- `downtown` schafft im Browser nur in 1 von 3 Läufen alle Ziele in 600 Versuchen. Lauf 3 kommt mit im Mittel 10 s je Versuch nicht über Ziel 1 hinaus; warum die Suche dort hängt, ist nicht untersucht (Task 152; in Node Task 144).
- Belegt ist nur: fehlt nach dem Neuladen ein Ziel, hat es schon die erste Sitzung nie erreicht. Am Speichern liegt es nicht.
- Zum Vergleich Node (`node scripts/bot-routes.mjs 600`, 6 Bots, feste Startwerte): `kurz` 2/2 (zuletzt in Versuch 102), `midtown` 4/4 (441), `downtown` 3/3 (338), Sitzung 2 jeweils alle Ziele in den ersten 6 Versuchen.

## Messfehler in der Vorlage aus Task 101
Bei Ankunft beginnt im selben Schritt Versuch 2. Wer die Ziele nur bei `tries === 1` abliest, verliert das letzte Ziel (erste Messung hier: `kurz` 1 statt 2). Unten ist es behoben.

## Aufruf (`run.sh <strecke> <ziele>`, im Projektordner)
```sh
FIRST="(() => { const n = window.netzschwinger; localStorage.clear(); n.race('$1'); let s = n.bots(), sec = 0; const t0 = Date.now();
  const tries = () => s.flying.reduce((a, f) => a + f.tries, 0);
  while (!s.flying.some((f) => f.best >= $2) && tries() <= 600 && Date.now() - t0 < 3000000) { n.learn(5); sec += 5; s = n.bots(); }
  const stored = localStorage.getItem('netzschwinger.bots.route.$1'); sessionStorage.setItem('saved', stored);
  return { route: s.route, seconds: sec, tries: tries(), best: s.flying.map((f) => f.best), storedLegs: JSON.parse(stored)?.legs.length, rechenzeit: Math.round((Date.now() - t0) / 1000) }; })()"
SECOND="(() => { const n = window.netzschwinger, saved = JSON.parse(sessionStorage.getItem('saved'))?.legs ?? []; n.race('$1');
  const key = (l) => JSON.stringify([l.trial, l.drifts, l.score]); let s = n.bots(), sec = 0; const loaded = s.legs.length;
  const same = JSON.stringify(s.legs.map(key)) === JSON.stringify(saved.map(key)); const first = s.flying.map(() => 0), done = [];
  while (s.flying.some((f) => f.tries === 1) && sec < 3000) { n.learn(1); sec++; s = n.bots(); s.flying.forEach((f, i) => { if (f.tries === 1 || (f.tries === 2 && !done[i])) { first[i] = Math.max(first[i], f.best); done[i] = f.tries === 2; } }); }
  return { route: s.route, loaded, sameKnowledge: same, goalsFirstTry: first, seconds: sec }; })()"
node scripts/browser-check.mjs /tmp/$1.png --eval "$FIRST" --reload "$SECOND"
```
