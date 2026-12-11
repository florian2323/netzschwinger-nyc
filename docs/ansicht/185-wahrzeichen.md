# Task 185: Wahrzeichen-Abnahme nach Tasks 165–180 (2026-12-09)

Kamerapunkte Task 209: weit `freeze(230, 440, 380, 0, 300, 0)`, mittel `freeze(70, 345, 160, 0, 308, 0)`, nah `freeze(38, 326, 62, 0, 312, 0)`.

Aufnahme wie in Task 155 (`netzschwinger.freeze`, Kamera 150 m vom Ziel, auf Höhe der oberen Hälfte), aber **nicht von exakt denselben Stellen**: die Kamerapunkte von 155 waren nirgends festgehalten, ich habe sie neu gewählt (Weltkoordinaten aus `data/`). Maßstab wie dort: Chrysler Building. Das Urteil ist Augenmaß am Bild. Wert: Dreiecke / Farben der eigenen Detailformen (aus den `create…`-Funktionen gezählt, Fenster der Stadtquader zählen nicht mit). Brücken: Details + Seile.

**Grenzen der Aufnahme:** Queensboro Bridge und Flatiron sind nachgeholt (Task 207, 2026-12-10, `--query menu=aus`): Flatiron `freeze(40, 130, 760, 103, 50, 875)`, Queensboro `freeze(1810, 110, -1920, 1810, 55, -2090)`. Das frühere „Standardbild“ beim Flatiron war kein Fehler von `freeze`: Mit Kamera (-3, 70, 770) steht man 4 m über dem Dach von `nyc1015583-3` (65,7 m), das Bild zeigt vor allem dieses Dach und sieht wie der Blick einer stehenden Figur aus. Bank of America Tower und The Spiral sind neu aufgenommen (Task 212, 2026-12-10, `--query menu=aus`, freie Sicht vorab gegen die Quader aus `data/nyc/buildings.json` gerechnet): Bank of America `freeze(-44, 380, -653, -314, 240, -732)`, Spiral `freeze(-1658, 300, -23, -1388, 190, -95)`. 30 Hudson Yards ist neu aufgenommen (Task 215, 2026-12-10, `--query menu=aus`, von Nordosten, weil die Plattform nach Norden ragt und von Südosten hinter dem Turm verschwindet; die untersten Geschosse verdecken Nachbarhäuser): ganz `freeze(-1060, 390, -223, -1398, 200, 100)`, Plattform `freeze(-1250, 430, -60, -1398, 330, 70)`. Madison Square Garden und UNO sind neu aufgenommen (Task 217, 2026-12-11, `--query menu=aus`): Garden `freeze(-577, 150, 273, -672, 22, 117)`, bisheriges „UNO“-Haus `freeze(1225, 129, -665, 1103, 77, -877)`, echtes Sekretariat `freeze(1560, 150, -640, 1210, 70, -810)`.

| Wahrzeichen | Bild | vorher (155) | nachher | Dreiecke / Farben vorher → nachher | im Bild zu sehen |
|---|---|---|---|---|---|
| Chrysler Building | [Bild](222-b-mittel.png) | gut | gut | 12544 / 2 → 9280 / 2 | Krone mit gestaffelten Bögen, dreieckigen Fenstern und Spitze (222) |
| Empire State Building | [Bild](209-empire-state-mittel.png) | gut | gut (Task 209, 2026-12-10) | 100 / 2 → 1372 / 4 | Pfeilerstreifen auf drei leuchtenden Stufen, dunkle Absätze, silberne Brüstung, Mast |
| Brooklyn Bridge | [Bild](221-brooklyn-boegen.png), [nah](221-brooklyn-boegen-nah.png) | gut | gut | 3692 → 3692 | Turm mit zwei Bögen (Spitze flach, erst nah zu sehen), Seile, Hänger, Fachwerk |
| Queensboro Bridge | [Bild](185-queensboro-bridge.png) | gut | gut | 3348 → 3348 | Stahlfachwerk in hohen Bögen, Turmpfosten |
| One World Trade Center | [Bild](185-one-wtc.png) | nackter Block | gut | 256 / 2 → 1288 / 5 | Glasraster, Verjüngung, Kanten |
| 30 Rockefeller Plaza | [Bild](185-rockefeller.png) | nackter Block | gut | 120 / 2 → 14880 / 4 | Pfeiler, Fensterreihen, Rücksprünge |
| Bank of America Tower | [Bild](216-krone-mittel.png) | etwas Details | gut (Task 216) | 96 / 2 → 2072 / 4 | Glasraster, schräge Facetten mit weißen Graten, schräge Glaskrone mit zwei Spitzen, Nadel |
| 30 Hudson Yards | [Bild](185-hudson-yards.png), [Plattform](215-hudson-yards-plattform.png) | etwas Details | etwas Details (Task 215) | 156 / 2 → 1188 / 2 | schräg abfallendes Dach, Glasraster, weiße Kanten, weit vorstehende Plattform; diese wirkt als Treppe aus fünf weißen Klötzen statt als Dreieck (Task 219) |
| UNO-Sekretariat | [Sekretariat](220-uno-weit.png), [nah](220-uno-nah.png) | nackter Block | gut (Task 220) | 72 / 2 → 108 / 3 | Raster, weiße Stirnseiten und dunkle Bänder sitzen auf dem Sekretariat von 1952 (`nyc1083875`) |
| Madison Square Garden | [Bild](217-madison-square-garden.png) | nackter Block | gut (Task 217) | 384 / 2 → 3192 / 4 | runde Fassade mit senkrechten Rippen, Fensterband, Dachring, Speichendach, Anbau |
| Met Life Tower | [Bild](185-met-life.png) | etwas Details | gut | 912 / 4 → 1332 / 5 | Uhr, Fensterreihen, Laterne |
| The Spiral | [Bild](185-spiral.png) | etwas Details | gut (Task 212) | 68 / 2 → 1848 / 3 | grüne Terrassen mit Deckenkanten winden sich in mehreren Runden um den dunklen Turm |
| New Yorker Hotel | [Bild](206-newyorker-mittel.png) | etwas Details | gut (Task 206) | 60 / 2 → 1800 / 5 | Rücksprünge mit rotbraunen Kanten, Pfeilerstreifen, Leuchtschrift „NEW YORKER“, Mast |
| New York Life Building | [Bild](185-ny-life.png) | etwas Details | gut | 84 / 2 → 288 / 2 | goldene Pyramide, Fenster, Gesims |
| Daily News Building | [Bild](208-daily-news-mittel.png) | etwas Details | gut (Task 208) | 348 / 2 → 1824 / 5 | gestufte Turmmasse, helle Pfeiler vor dunkelroten Fensterstreifen, Relief-Feld am Eingang |
| Williamsburg Bridge | [Bild](185-williamsburg-bridge.png) | etwas Details | gut | 3324 → 7740 | Stahlfachwerk der Türme, Seile |
| Manhattan Bridge | [Bild](185-manhattan-bridge.png) | etwas Details | gut | 3228 → 7788 | Fachwerktürme mit Bogen, Kugeln |
| George Washington Bridge | [Bild](185-george-washington-bridge.png) | etwas Details | gut | 3228 → 10764 | Gitterfachwerk, großer Bogen |
| Flatiron Building | [Bild](214-flatiron-mittel.png), [nah](214-flatiron-nah.png) | etwas Details | gut (Task 214) | nicht gezählt → 1500 / 7 | schmaler Keil in warmem Stein, dreiteilige Fassade, Erker, auskragendes dunkles Hauptgesims |
| Freiheitsstatue | [Bild](213-a-mittel.png), [nah](213-a-nah.png) | etwas Details | gut (Task 213) | 676 / 3 → 2704 / 6 | Sternfort, gegliederter Granitsockel mit Säulen und Balkon, Figur mit Strahlenkrone und Fackel; das Gewand wirkt nah wie ein Bündel Rohre |

**Ergebnis (Stand Task 218, 2026-12-11):** Kein „nackter Block“ mehr (vorher 4). 19 gut (vorher 4), 1 etwas Details (vorher 12).

Noch „etwas Details“:
- 30 Hudson Yards: Der Plattform „Edge“ fehlt die spitz zulaufende Dreiecksfläche, sie ist eine Treppe aus fünf Klötzen (Task 219, offen).

Offene Schwäche an einem als „gut“ eingestuften Bau: Die Spitze der Brooklyn-Bögen ist flach (Task 223, offen).

Zählung Task 218: Dreiecke und verschiedene Materialien (zweite Zahl) der Gruppe aus der jeweiligen `create…`-Funktion, Canvas für die Fenstertexturen nachgestellt, darum jetzt auch Flatiron. Nicht neu gezählt: Brücken und Empire State (seit ihrem Eintrag nicht geändert).

Kamerapunkte Task 221 (2026-12-11, `--query menu=aus`): Chrysler `freeze(638, 262, -656, 583, 268, -731)`, Brooklyn-Turm `freeze(1190, 60, 4491.5, 1286, 62, 4521.5)`, nah `freeze(1238, 58, 4506.5, 1286, 64, 4521.5)`.
