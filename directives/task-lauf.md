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
Aktuelle Stufe: 4 (Florian, 2026-12-02: „nur noch wenig selber eingreifen“). Ein Lauf startet stündlich von selbst, erledigt einen Task, committet lokal und hört auf. Push und Veröffentlichen weiterhin nur nach Rückfrage.

### Geschmacksfragen ohne Florian
Statt zu warten: selbst wählen nach den Regeln unten, die Varianten per URL-Schalter (`?name=a|b|c`) behalten, die Wahl unter „Zur Ansicht“ in `TASKS.md` eintragen (was, welcher Schalter, warum). Florian sieht gesammelt nach und kann umstellen. Ein 🎨-Task gilt dann als erledigt bis auf Florians Blick.

### Regeln aus Florians bisherigen Entscheidungen
1. **Spielgefühl vor Physiktreue:** Die Bewegung soll sich flüssig und kontrollierbar anfühlen. Nie ruckartig nach oben schießen, nie „Mond“, nie auf der Straße festsitzen. Echte Schwerkraft bleibt.
2. **Steuerung reagiert sofort und kräftig:** Im Zweifel stärker (WASD in der Luft, Laufen, Einholen). Korrektur in der Luft verschiebt, statt Schwung zu erzeugen.
3. **Wände helfen, statt zu strafen:** Ecken und Fassaden sollen nicht hängen lassen oder hochschleudern; schräg umlenken, frontal bremsen.
4. **Mehr Stadt, mehr Wasser:** Lieber das ganze Manhattan mit Flüssen und Brücken als eine kleine perfekte Ecke. Größe und Speicher danach optimieren, nicht vorher begrenzen.
5. **Wahrzeichen schön, Füllhäuser egal:** Aufwand in Sichtbares und Bekanntes (Brücken, ESB, Chrysler, One WTC), nicht in beliebige Häuser.
6. **Kräftig statt ähnlich:** Varianten müssen sich deutlich unterscheiden. Florian mag Glas, Glanz und kräftige Farben, keine einheitlich roten und grauen Klötze. Figur blau-rot, eigene Figur, kein Spider-Man.
7. **Morgenlicht** ist Standard; was Florian nicht unterscheiden kann, fliegt raus.
8. **Leistung zählt:** Höchstens 60 Bilder je Sekunde, kein lauter Lüfter, kein Ruckeln. Was das Bild ruckeln lässt, wird gebaut wie ein Fehler behoben.
9. **Bots lernen wie der Spieler:** gleicher Start (ESB), gleiche Regeln; Fehler mit Bots messen statt raten.
10. **Fortschritt vor Perfektion:** spielbar und gut genug, später nachbessern.

### Was weiter auf Florian wartet
Push, Veröffentlichen (Task 21), neue Abhängigkeiten, neue Directives, `CLAUDE.md`, `.claude/`, Texte unter Florians Namen (README, Task 22: Entwurf schreiben, nicht freigeben). Solche Tasks überspringen und unter „Zur Ansicht“ vermerken.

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
