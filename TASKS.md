# Tasks

Ablauf: `directives/task-lauf.md`.

## Woche 1: Stadt sichtbar

- [x] **1. Szene:** (2026-11-30; Boden und Konsole in Chrome ohne Fenster geprüft, Maus von Florian geprüft) `src/main.js` mit Renderer, Kamera, Licht und grauem Boden (1000 × 1000 m); `index.html` lädt das Skript. Kamera per OrbitControls drehbar.
  - Fertig, wenn: `npm run dev` zeigt den Boden, Maus dreht die Kamera, keine Fehler in der Konsole.
- [x] **2. Gebäudedaten:** (2026-11-30; kaputte Datei getestet: scheitert) `data/buildings.json` mit 3 Quadern von Hand (`id`, `x`, `z`, `width`, `depth`, `height`) und `tests/buildings.test.js` als Schema-Check.
  - Fertig, wenn: Test grün; ein absichtlich kaputter Eintrag (z. B. Höhe fehlt) lässt ihn scheitern.
- [x] **3. Gebäude zeigen:** (2026-11-30; Lage und Höhe per Test, Bild per Browserprüfung) `src/world/buildings.js` erzeugt aus der JSON-Datei Quader in der Szene.
  - Fertig, wenn: die 3 Quader stehen an den richtigen Stellen und Höhen.
- [x] **4. Empire State Building:** (2026-11-30; neues Feld `base` nach Florians Wahl; Blockmaße geschätzt, Gesamthöhe 381 m per Test) im Ursprung als 3–4 gestapelte Quader, Gesamthöhe 381 m (ohne Antenne).
  - Fertig, wenn: es ist das höchste Gebäude der Szene und steht bei (0, 0, 0).
- [x] **5. Mehr Gebäude:** (2026-11-30; 20 Gebäude plus Empire State Building, alle `source: estimate`; Prüfung `scripts/check-buildings.mjs`) auf etwa 20 Gebäude rund um das Empire State Building erweitern (Höhen grob geschätzt, als Schätzung markiert).
  - Fertig, wenn: Schema-Test grün, keine Überschneidungen am Boden.

## Woche 2: Bewegen

- [x] **6. Maussteuerung:** (2026-11-30; von Florian geprüft) `src/player/controls.js` mit Pointer Lock, Maus dreht den Blick (Ego-Perspektive).
  - Fertig, wenn: Klick ins Bild sperrt die Maus, Esc gibt sie frei.
- [x] **7. Schwerkraft:** (2026-11-30; dazu Tests für Bildraten-Unabhängigkeit und Wurf; eine vereinfachte Rechnung fällt durch) `src/physics/gravity.js` als reine Funktion `step(state, dt)` und `tests/gravity.test.js`.
  - Fertig, wenn: Test prüft freien Fall (nach 1 s etwa 4,9 m gefallen, Geschwindigkeit etwa 9,81 m/s).
- [x] **8. Laufen und Absturz:** (2026-11-30; Tests für Landen und Neustart, von Florian geprüft; Schwerkraft bleibt echt) WASD auf dem Dach, über die Kante fällt man; unter y = 0 Neustart oben auf dem Empire State Building.
  - Fertig, wenn: von Hand geprüft, Neustart passiert jedes Mal.

## Woche 3: Schwingen von A bis Z

Ziel: einmal komplett belegt, dass der Kern trägt, bevor die Stadt wächst.

- [x] **9. Kollision:** (2026-11-30; Gegenprobe: ohne Kollision fallen 3 Tests durch) Spieler kommt nicht in Gebäude hinein; läuft er schräg gegen eine Wand, gleitet er daran entlang. Zustand bekommt `vx`, `vz` (Schwung in der Luft bleibt erhalten, Landung stoppt ihn).
  - Fertig, wenn: Tests für Wand stoppt, Entlanggleiten, Fallen dicht an einer Fassade; bisherige Tests grün.
- [x] **10. Faden schießen:** (2026-11-30; Linie per `check:browser --eval` fotografiert) `src/player/web.js` findet per Strahl aus der Blickrichtung den ersten Gebäudepunkt (höchstens 300 m weit); Linksklick hängt den Faden dort ein, Rechtsklick löst ihn; der Faden ist als Linie sichtbar.
  - Fertig, wenn: Tests für Treffer, Fehlschuss (Himmel, zu weit) und verdecktes Ziel; Linie im Screenshot.
- [x] **11. Pendel:** (2026-11-30; feste Physikschritte 1/120 s, nach 20 s noch 97,7 % Energie) `src/physics/rope.js`: Faden hält die Länge (nur Zug, kein Druck), Gebäude bremsen weiter. Nach dem Lösen fliegt man mit dem Schwung weiter.
  - Fertig, wenn: Tests für Fadenlänge, Energie (höchstens wenige Prozent Verlust) und Schwingungsdauer etwa 2π·√(L/g) bei kleinem Ausschlag.
- [x] **12. Durchlauf A bis Z:** (2026-11-30; Test grün, Florian hat es selbst geschafft) Test spielt eine feste Eingabe ab: vom Empire State Building Faden schießen, schwingen, lösen, auf einem anderen Dach landen. Dazu von Hand gespielt.
  - Fertig, wenn: Test grün, und Florian hat es selbst geschafft.

## Woche 4: OSM-Pilot (echte Gebäude)

Ablauf nach `directives/pilot.md`: eine Kachel komplett, danach übernimmt das Skript die übrigen.

- [x] **13. Rohdaten holen:** (2026-11-30; Kachel 0_0, 90 Elemente; Overpass-Server oft ausgelastet, Skript wechselt Server und wiederholt) `scripts/osm-fetch.mjs <kachel>` lädt Gebäude und Gebäudeteile einer Kachel (250 × 250 m) über die Overpass-API nach `data/osm/raw/`. Vorhandene Dateien werden nicht neu geladen.
  - Fertig, wenn: Rohdaten der Kachel mit dem Empire State Building liegen im Repo; Quellenangabe (ODbL) in der README.
- [x] **14. Umrechnen:** (2026-11-30; 188 Quader; unregelmäßige Grundrisse in Rechtecke zerlegt; Empire State Building laut OSM: Dach 390 m, Antenne 443 m) `scripts/osm-convert.mjs` macht aus Rohdaten Quader im eigenen Format (`source: "osm"`): Meter um das Empire State Building, Achsen am Straßenraster von Manhattan ausgerichtet, Höhe aus `height` oder `building:levels`, Gebäudeteile gestapelt über `min_height`.
  - Fertig, wenn: Referenzdatei der Pilot-Kachel (Golden File) und Tests: gute Rohdaten ergeben sie, kaputte (ohne Höhe, ohne Umriss) werden gemeldet; Empire State Building etwa 381 m.
- [x] **15. Einbauen:** (2026-11-30, 615c334; Florian ist geschwungen) Spiel lädt die OSM-Kacheln statt der geschätzten Gebäude; Start und Durchlauf A bis Z passen sich an.
  - Fertig, wenn: `npm run check` grün, Florian ist von Hand geschwungen.
- [x] **16. Übergabe:** (2026-11-30; statt 25 OSM-Kacheln eine Abfrage bei NYC Open Data, 4310 Quader; Empire State Building bleibt aus OSM; `npm run nyc`) Die übrigen Kacheln des Bodens (1250 × 1250 m) laufen nur noch über die Skripte.
  - Fertig, wenn: alle 25 Kacheln drin, ohne Handarbeit, `npm run check` grün.

## Später (noch nicht zerlegen)

- Kamera kommt nicht in Gebäude (von innen sieht man sonst die dunkle Unterseite gestapelter Quader als schwarzes Quadrat am Himmel)
- Aussehen: Fenster, Farben, Licht (Geschmack: Florian wählt aus Varianten)
- Deploy auf GitHub Pages, README fürs Portfolio
