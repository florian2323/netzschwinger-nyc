# Directive: Ein Task-Lauf

Gilt, wenn: ein Task aus `TASKS.md` erledigt wird.

## Ablauf
1. Obersten offenen, nicht blockierten (⛔) Task in `TASKS.md` nehmen. Nur diesen.
2. Akzeptanzkriterium lesen. Ist es nicht prüfbar: abbrechen (siehe unten).
3. Umsetzen. Höchstens 1–2 Dateien plus zugehöriger Test.
4. `npm run check` ausführen (Tests, Gebäudedaten, Browser). Rot: Ursache beheben, nicht den Test aufweichen. Den Screenshot (`dist/screenshot.png`) ansehen.
5. Task abhaken mit Datum und Commit, committen nach `directives/dokumentation.md`.

## Abbrechen statt raten
Passt etwas nicht zum Task oder zur Directive: nach `directives/problem-lauf.md` in `PROBLEME.md` eintragen, den Task blockieren und mit dem nächsten unabhängigen Task weitermachen.

## Autonomie
Aktuelle Stufe: 1–2 (Florian liest alles und gibt einzeln frei). Ein Zeitplan oder automatischer Start erst ab Stufe 4 und nur nach Florians Entscheidung. Stufen: Projekt-Starter-Skill, „Autonomie schrittweise erhöhen“.

## Befehle
- Alle Prüfungen: `npm run check` (Exit 0 = grün)
- OSM-Kacheln holen, umrechnen, prüfen: `npm run osm` (siehe `directives/osm-kachel.md`)
- Kennzahlen: `npm run metrics` (schreibt `public/dashboard/metrics.json` und `docs/tokens.md`; ansehen unter http://localhost:5173/dashboard/index.html)
- Tests: `npm test`
- Gebäudedaten: `node scripts/check-buildings.mjs [datei]`
- Entwicklungsserver: `npm run dev` (http://localhost:5173)
- Bauen: `npm run build`
- Browserprüfung: `npm run check:browser` (baut, öffnet Chrome ohne Fenster, Exit 1 bei Konsolenfehlern, Screenshot nach `dist/screenshot.png`)
- Browserprüfung mit Aktion: `node scripts/browser-check.mjs --eval "window.netzschwinger.place(0, 381, -10.5)"` (Testzugang `window.netzschwinger` in `src/main.js`: `place`, `look`, `shoot`, `release`)

## Learnings
(noch keine)
