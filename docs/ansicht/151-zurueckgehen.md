# Task 151: Zurückgehen bei Stillstand (Variante A), nach Task 93/182 neu gemessen (2026-12-09)

**Ergebnis: nicht übernommen.** `src/game/bot.js`, Test und Skript sind unverändert (alles zurückgenommen). Der Grund steht unten.

Gebaut und kurz geprüft war A in `src/game/bot.js`: ein gemeinsamer Zähler im Pool (`pool.stall`), nach 100 Versuchen ohne neuen
besten Stand 1, 2, … 8 Stände zurück, ein Ziel oder neuer bester Stand setzt ihn zurück; Test: sieben Stände werden nacheinander zu
6, 4 und 1 (Ziele bleiben). Der Test war grün. Die Wirkung gegenüber heute ist aber nicht belegt.

Messung: heutiger Stand (Steuerung aus 93/182, ohne Ausrichten, Gegenlenken) gegen denselben Stand mit A, je gleiche Startwerte.

## Südspitze (`node scripts/bot-island-seeds.mjs sued <Startwert>`, sechs Bots, 1501 Versuche)

| Startwert | ohne A | bester Rest | mit A | bester Rest |
|---|---|---|---|---|
| 5 | erreicht (969 Versuche) | 150 m | nicht erreicht | 2175 m |
| 11 | nicht erreicht | 2668 m | nicht erreicht | 2268 m |
| 1000 | nicht erreicht | 3174 m | nicht erreicht | 2179 m |

Ohne A 1 von 3, mit A 0 von 3. Task 128 maß 12 von 12 mit A, aber vor Task 93 und 182 (alte Steuerung, mit Ausrichten); dieses
Ergebnis trägt unter der heutigen Steuerung nicht. Mit A kommen zwei Startwerte näher ans Ziel (Rest 2,2 km statt 2,7 und 3,2 km),
der dritte verliert sein Ziel; bei drei Startwerten ist das keine Aussage zugunsten von A.

## Zeitrennen-Strecken (`TUNE=93 node scripts/bot-routes.mjs 600 <Strecke>`)

| Strecke | ohne A | mit A |
|---|---|---|
| kurz | 2/2, Sitzung 2 in Versuch 6 | gleich (Zahlen identisch) |
| downtown | 2/3, Sitzung 1 und 2 | gleich (Zahlen identisch) |
| midtown | nach über 50 CPU-Minuten ohne Ergebnis, abgebrochen | nach über 110 CPU-Minuten ohne Ergebnis, abgebrochen |

Midtown ist mit diesem Skript unter `TUNE=93` auf diesem Rechner (Last 4–9) nicht in vertretbarer Zeit fertig, mit und ohne A:
keine Aussage. Kurz und Downtown haben keine Zwischenstände, A greift dort nicht.

## Folgerung
A ändert an den Strecken nichts und hilft an der Südspitze nicht belegt. Nächster Schritt wäre ein Versuch mit allen zwölf
Startwerten aus 128 (rund 2 Stunden bei vier Kernen) für ohne und mit A. Ohne diese Zahlen wird A nicht eingebaut (Grundsatz 9).
Offen bleibt, warum die Südspitze unter der neuen Steuerung schlechter erreicht wird als in 128 (7 von 12 damals ohne A).
