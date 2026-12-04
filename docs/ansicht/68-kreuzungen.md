# Task 68: Kreuzungen (2026-12-04)

Gemessen mit `tests/crossing.test.js`: Testflug über die 5th Avenue in der echten Stadt (`tests/fixtures/cross-flight.js`), 10 Starts (5 Stellen, 60 und 80 m hoch), Seil automatisch. Querstraßen alle 80 m (angenommen).

- Geradeaus (nur W) über 5 Querstraßen: vorher bis 180° Abweichung (der Flug schwang zurück), nachher 0°.
- 90° mit gehaltenem D: nachher 37 bis 137 m Weg (Grenze 160 m). Vorher gab es kein gesteuertes Abbiegen; die Werte „vorher“ zeigen, nach wie viel Weg die Richtung zufällig 90° erreichte.
- Regel (`src/physics/rope.js`): Wer höchstens 30° neben der Flugrichtung schaut und einen Treffer höchstens 45° seitlich hat, dessen Drehpunkt wird auf die Flugbahn gedreht. A oder D am Seil dreht Flugrichtung und Drehpunkt mit 60°/s. Alte Fassung: `?kreuzung=a`. Gilt auch für die Bots.
- Die Anker-Wahl selbst ist unverändert: Der genau angepeilte Mast gewinnt weiter (Task 52); gedreht wird nur der Drehpunkt, der Faden ist weiter bis zum Mast gezeichnet.
- Nicht gemessen: andere Straßen als die 5th Avenue, ob die Kurve in der Querstraße landet (nur Richtung und Weg). Noch von niemandem gespielt.

| Start z | Höhe | geradeaus vorher (Weg / Abweichung) | geradeaus nachher | 90° vorher | 90° nachher |
|---|---|---|---|---|---|
| 500 | 60 | 388 m / 180° | 420 m / 0° | 148 m | 111 m |
| 500 | 80 | 239 m / 180° | 420 m / 0° | 99 m | 37 m |
| 300 | 60 | 135 m / 180° | 420 m / 0° | 146 m | 46 m |
| 300 | 80 | 249 m / 177° | 420 m / 0° | 174 m | 45 m |
| 100 | 60 | 419 m / 180° | 420 m / 0° | 106 m | 92 m |
| 100 | 80 | 419 m / 180° | 420 m / 0° | 100 m | 66 m |
| -100 | 60 | 67 m / 180° | 420 m / 0° | 64 m | 118 m |
| -100 | 80 | 304 m / 180° | 420 m / 0° | 292 m | 61 m |
| -300 | 60 | 420 m / 180° | 420 m / 0° | 444 m | 92 m |
| -300 | 80 | 392 m / 180° | 420 m / 0° | nicht | 137 m |
