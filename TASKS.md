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

## Später (noch nicht zerlegen)

- Faden schießen (Linksklick, Raycast), lösen (Rechtsklick), Pendelphysik
- Kollision mit Gebäuden: Spieler und Kamera kommen nicht hinein (von innen sieht man sonst die dunkle Unterseite gestapelter Quader als schwarzes Quadrat am Himmel)
- OSM-Import als Pilot (`directives/pilot.md`)
- Deploy auf GitHub Pages, README fürs Portfolio
