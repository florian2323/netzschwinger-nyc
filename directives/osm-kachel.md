# Directive: OSM-Kachel übernehmen

Gilt, wenn: Gebäude einer Kachel aus OpenStreetMap ins Spiel kommen oder neu geladen werden.

Seit 2026-11-30 ist NYC Open Data die Hauptquelle (`npm run nyc`: holen, umrechnen, prüfen; Regeln oben in `scripts/nyc-convert.mjs`). Aus OSM kommt nur noch das Empire State Building (Kachel 0_0, mit Stufen und Antenne). Dächer und Boden zeigen ein Luftbild (`npm run ortho`, `src/world/ortho.js`). Brücken: `npm run bridges` (Türme und Widerlager aus OSM als Quader, Fahrbahn und Seile nur Grafik; Regeln oben in `scripts/bridges-convert.mjs`). Die Grenzen des Spielfelds stehen nur in `GROUND` in `scripts/osm-geo.mjs`; zum Erweitern dort ändern (und die Luftbild-Streifen `ORTHO_TILES` daneben), dann `npm run nyc` und `npm run ortho`.

## Eingabe
Kachelname `i_k` mit i, k von -2 bis 2 (Mitte bei i · 250 m, k · 250 m um das Empire State Building). `--alle` für alle fehlenden Kacheln.

## Schritte
1. `node scripts/osm-fetch.mjs <kachel>` (oder `--alle`): lädt nach `data/osm/raw/<kachel>.json`. Vorhandene Dateien bleiben; `--neu` lädt neu.
2. `node scripts/osm-convert.mjs <kachel>` (oder `--alle`): schreibt `data/osm/<kachel>.json` und listet Probleme.
3. `npm run check`.
4. Rohdaten und umgerechnete Datei zusammen committen; Probleme in die Commit-Nachricht.

## Ausgabe
`data/osm/raw/<kachel>.json` (Rohdaten, Referenz) und `data/osm/<kachel>.json` (Quader). Der Test `tests/osm.test.js` vergleicht beide bei jedem Lauf.

## Abbrechen (in `PROBLEME.md` eintragen) statt anpassen
- Kein Server antwortet nach allen Runden: später erneut, nichts von Hand nachtragen.
- `npm run check` rot wegen Überschneidung oder Grenze: Umrechnungsregel prüfen, nicht die Daten von Hand ändern.
- Mehr als 10 % der Elemente einer Kachel als Problem gemeldet.

## Nicht tun
- Umgerechnete Dateien von Hand bearbeiten: sie entstehen nur aus den Rohdaten.
- Rohdaten neu laden, ohne den Grund zu nennen: neue OSM-Stände ändern die Referenz.

## Learnings
- Bessere Quelle für Umrisse und Höhen: NYC Open Data „Building Footprints“ (`https://data.cityofnewyork.us/resource/5zhs-2jue.json`, Abfrage `$where=within_box(the_geom, …)`, Höhe `height_roof` in Fuß). Ganzes Gebiet in einer Abfrage (1.713 Gebäude, 14 s), Höhe bei jedem Gebäude, aber keine Gebäudeteile (keine Stufen, keine Antenne). Overpass brauchte für 8 von 25 Kacheln über 20 min (2026-11-30).
- Überschneidungen benachbarter Gebäude kamen von der Abkürzung „Grundriss füllt ≥ 95 % → ganzes Rechteck“: bei schrägen Gebäuden ragen die Ecken bis 6 m in den Nachbarn. Immer aufs gemeinsame 1-m-Raster zerlegen, dann gehört jede Zelle höchstens einem Gebäude (27 → 0 Überschneidungen bis auf echte Überlagerungen der Quelldaten).
- Die Overpass-Server sind kostenlos und oft ausgelastet (502, Timeout, XML-Fehlerseite statt JSON); das Skript wechselt den Server und wiederholt.
- Erweitert man das Feld (2026-12-01: nach Norden bis in den Central Park, nach Osten bis in den East River), kommen Krankenhäuser (Bellevue, NYU Langone, PLUTO-Klasse I) und das UN-Gelände hinzu: Nutzung `other`, und sie zerfallen in Hunderte Quader. Quoten darum je Gebäude zählen, nicht je Quader. Im Westen (Hudson, 2026-12-01) kommen Garagen, Lager, Schulen, Kirchen und Theater dazu, ebenfalls `other`: Die PLUTO-Verknüpfung prüft man darum über `floors`, nicht über `use`.
- Das Straßenraster von Manhattan steht 29° östlich von Nord; an den Gebäudekanten der Kachel 0_0 nachgemessen (mittlere Abweichung −0,15°).
- Südlich der 14th Street liegen die Straßen nicht im Raster von Midtown: schräge Grundrisse zerfielen auf dem 1-m-Raster in Treppen (10,5 Quader je Gebäude, 152 000 Quader, 20 MB). Abhilfe: Spielraum `SLACK` (3 m) in `rectangles`, Zeilen mit fast gleicher Spanne werden zum gemeinsamen Kern zusammengelegt: 71 000 Quader, 5,5 % weniger Grundfläche, nie größer, also keine neuen Überschneidungen (2026-12-01).
- Randzone um die Mitte reicht nicht: Ein großes Gebäude am Battery Park ragte trotz 75 m Rand über den Boden. Regel jetzt: ganzer Umriss auf dem Boden (2026-12-01).
- Ein Luftbild hat höchstens 4096 Pixel je Seite; für ein größeres Feld in Kacheln teilen (`ORTHO_TILES`), sonst wird es gröber als etwa 1,5 m je Pixel.
- Der Luftbild-Dienst passt den angefragten Ausschnitt still an das Seitenverhältnis des Bildes an (in Grad, nicht in Metern): Gebäude standen am Rand bis einige hundert Meter neben ihrem Bild, am East River im Wasser. Darum mit `f=json` abrufen und den gelieferten Ausschnitt speichern (2026-12-01).
- Nur Manhattan (BIN 1...): Brooklyn, Queens und New Jersey bleiben flach im Luftbild, die Flüsse wirken breit, die Datenmenge bleibt klein.
- Overpass `out tags geom` lässt die Mitglieder von Relationen weg (Manhattan Bridge ist eine Relation): für Umrisse aus Relationen `out geom` (2026-12-01).
- Brückentürme stehen in OSM als `bridge:support=pylon` mit `height`, Widerlager als `abutment`: so liegen sie genau aufs Luftbild, ohne Schätzung.
- Platzhalter-BIN: Mehrere Gebäude ohne eigene Nummer tragen BIN 1000000 (im Norden Manhattans). Ab dem zweiten bekommen sie eine laufende Nummer (`nyc1000000b2`), sonst doppelte IDs (2026-12-01).
- Ein Shader kann nur etwa 16 Bilder gleichzeitig nutzen: Bei 36 Luftbild-Kacheln bekommt jedes 400-m-Gebäudestück das Material seiner Kachel (Bild und Bildkoordinaten als Uniforms, ein Shader für alle). Kachelgrenzen und `GROUND` liegen darum auf Vielfachen von 400 m.
- Ganz Manhattan hat etwa 45 000 Gebäude: Abfragegrenze steht auf 100 000, `nyc-fetch` bricht ab, wenn sie erreicht wird.
