# Directive: OSM-Kachel übernehmen

Gilt, wenn: Gebäude einer Kachel aus OpenStreetMap ins Spiel kommen oder neu geladen werden.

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
- Die Overpass-Server sind kostenlos und oft ausgelastet (502, Timeout, XML-Fehlerseite statt JSON); das Skript wechselt den Server und wiederholt.
- Das Straßenraster von Manhattan steht 29° östlich von Nord; an den Gebäudekanten der Kachel 0_0 nachgemessen (mittlere Abweichung −0,15°).
