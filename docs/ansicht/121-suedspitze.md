# Task 121: Südspitze mit mehreren Startwerten (2026-12-06)

Messung mit `node scripts/bot-island-seeds.mjs sued <Startwert>...`: sechs Bots mit gemeinsamem Wissen (`flyBots`, wie im Test),
je Startwert höchstens 1500 Versuche, Strecke ESB bis Südspitze (ein Ziel, keine Zwischenziele). Vier Läufe parallel auf 4 Kernen
(Sekunden daher länger als einzeln gemessen).

| Startwert | Ergebnis | Versuche | Sekunden |
|---|---|---|---|
| 0 | erreicht | 1380 | 1660 |
| 1000 | nicht | 1501 | 1931 |
| 2000 | erreicht | 860 | 494 |
| 4000 | erreicht | 273 | 338 |
| 5 | nicht | 1501 | 2910 |
| 11 | nicht | 1501 | 1452 |
| 23 | erreicht | 211 | 431 |
| 37 | nicht | 1501 | 1814 |
| 59 | nicht | 1501 | 2428 |
| 71 | erreicht | 1133 | 1376 |
| 83 | erreicht | 853 | 1545 |
| 97 | erreicht | 412 | 890 |

**Ergebnis:** 7 von 12 Startwerten erreichen die Südspitze innerhalb von 1500 Versuchen (58 %); bei den Erreichten liegt der
Median bei 860 Versuchen. Nie in einem Quader (`innen` 0 überall). Der Startwert 4000 im Test gehört zu den schnellsten (273),
ist also ein günstiger, kein typischer Fall.

**Nicht gemacht:** Wo die fünf gescheiterten Läufe hängen bleiben (welcher Aufsatz, welcher Abschnitt), ist nicht untersucht;
mit nur einem Ziel meldet das Skript dafür keinen Zwischenstand. Der Test bleibt bei Startwert 4000, denn ohne ausgesuchten
Startwert wäre er in rund 40 % der Fälle rot, und mehr Versuche kosten Stunden (Task 122 will den Test kürzer, nicht länger).

## Nachtrag (Task 123)

Wo die fünf gescheiterten Startwerte hängen (Tabelle je Startwert, bester Stand, häufigste Endart und Zelle): `docs/ansicht/123-suedspitze-haengen.md`. Kurz: fünf verschiedene Stellen, keine gemeinsame Lücke.
