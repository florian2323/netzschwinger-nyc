# Task 72: Rundblick vom Empire State Building (2026-12-06)

Bilder von der Antennenspitze (1, 443, -1,5), 60° Bildwinkel, Blick 8° nach unten, mit `browser-check.mjs`:
`(window.netzschwinger.play(), window.netzschwinger.freeze(1,443,-1.5, lx, 300, lz))`.
Richtungen im Spielraster: Nord = -z (rund 29° östlich der geografischen Nordrichtung), Ost = +x, Süd = +z, West = -x.
Bilder: `72-rundblick-nord.png`, `-ost.png`, `-sued.png`, `-west.png`.

Gebaut sind: Chrysler Building (583, -731), One WTC (-117, 4569), Freiheitsstatue (-1148, 8187), vier Brücken
(Brooklyn, Manhattan, Williamsburg, George Washington) und Queensboro (ohne Türme, Fachwerkträger bei z ≈ -2100).

| Richtung | im Bild klar erkennbar | gebaut, aber im Bild nicht zu erkennen | fehlt (Vorschlag) |
|---|---|---|---|
| Nord | Chrysler Building (rechts, mit Krone) | Queensboro Bridge (Nordost, weit und im Dunst) | Central Park (Grünfläche, Reservoir), Rockefeller Center / GE Building, Met Life Building, Flatiron |
| Ost | keines | Queensboro Bridge | UNO-Hauptquartier (Ostrand, etwa 1,5 km), Queensboro mit Türmen, Roosevelt Island / Seilbahn |
| Süd | One WTC (Horizont, Mitte) | Brooklyn, Manhattan, Williamsburg Bridge (Südost, 4 bis 5 km), Freiheitsstatue (8 km) | Flatiron Building (nahe, 1,5 km), Woolworth Building, Wall Street |
| West | keines | George Washington Bridge (Nordwest, 11 km) | Hudson Yards, Madison Square Garden / Penn Station, Hochhäuser am Hudson, Hudson-Piers |

Rangfolge (schwächste zuerst): West (0 erkennbar) vor Ost (0) vor Nord (1) vor Süd (1).
Geratenes: Ob die Brücken und die Statue im Bild wirklich fehlen oder nur im Dunst verschwinden, ist an den Bildern
allein nicht zu trennen; das misst Task 109. Lagen der fehlenden Bauten sind aus dem Gedächtnis geschätzt, vor dem Bau
mit Koordinaten aus den OSM-Daten belegen.

## Messung (Task 109, `tests/rundblick.test.js`, 2026-12-06)
Von der Antennenspitze, Ziel = Spitze (Brücken: Turmspitze, Queensboro Fahrbahnmitte + 14 m), im Blick = nicht von Quadern
verdeckt und mindestens 0,75° groß (halber Daumennagel am ausgestreckten Arm; Dunst zählt nicht):

| Richtung | im Blick (Test) | verdeckt oder zu klein |
|---|---|---|
| Nord | Chrysler Building | George Washington Bridge (verdeckt von `nyc1090180-2`) |
| Ost | Queensboro Bridge | — |
| Süd | One WTC, Flatiron Building, Brooklyn Bridge, Williamsburg Bridge | Manhattan Bridge (verdeckt von `nyc1089771-15`), Freiheitsstatue (0,56°, zu klein) |
| West | keines | George Washington Bridge liegt im Nordsektor (Nordwest, Blick aus der Mitte des Nordsektors geht über den Rand) |

Abweichungen zu den Bildern: Der Test sieht Flatiron, Brooklyn, Williamsburg und Queensboro frei, auf den Bildern waren sie
im Dunst kaum zu erkennen. Der Engpass dort ist also der Dunst, nicht Lücken im Bau; das sollte Task 113 prüfen.
Untergrenzen im Test: Nord 1, Ost 1, Süd 4, West 0 (dürfen nur steigen).

Nach Task 110: West 2 (Hudson Yards, Madison Square Garden; beide standen schon als Quader in den Daten, nur nicht in der Liste), Untergrenze West 2.

Nach Task 111: Ost 2 (UNO-Hauptquartier, Queensboro Bridge), Untergrenze Ost 2. Beide im Dunst kaum lesbar; der Test zählt ohne Dunst (Task 114).

Nach Task 112: Nord 3 (Chrysler Building, Rockefeller Center, Central Park als Bodenfläche mit Reservoir), Untergrenze Nord 3. Vom ESB aus ist der Park erst ab etwa 3 km frei sichtbar (näher verdecken ihn Midtown-Türme).

Nach Task 114 (Dunst eingerechnet, `fogRange` aus `src/world/sky.js`, Grenze 67 % Dunst; Entfernung und Dunstanteil je Wahrzeichen mit `RUNDBLICK_LISTE=1 npx vitest run tests/rundblick.test.js`):
| Richtung | zählt | im Blick, aber im Dunst |
|---|---|---|
| Nord | Chrysler Building (8 %), Rockefeller Center (18 %) | Central Park (94 %, 4,6 km) |
| Ost | UNO-Hauptquartier (20 %), Queensboro Bridge (59 %) | — |
| Süd | Flatiron Building (8 %) | One WTC (95 %), Brooklyn Bridge (98 %), Williamsburg Bridge (79 %); Manhattan Bridge verdeckt, Freiheitsstatue zu klein |
| West | Madison Square Garden (5 %), Hudson Yards (18 %) | — |
Abweichung zu Task 113 (Süd 4 → 1, Nord 3 → 2): Der Dunst endet bei 4800 m; Wahrzeichen jenseits von rund 3,5 km tragen schon über zwei Drittel davon. Das passt zu den Bildern (One WTC und die Brücken blass), die Untergrenzen sind darum ehrlich gesenkt (Nord 2, Ost 2, Süd 1, West 2). Süd ist jetzt die schwächste Richtung. Entscheidung für Florian ist das nicht, nur Messung.

Nach Task 116: Ost 3 (UNO-Hauptquartier 20 %, Daily News Building 13 %, Queensboro Bridge 59 %), Untergrenze Ost 3. Bild `116-rundblick-ost.png`: das Daily News Building ist im Rundblick klein zwischen den Hochhäusern der East Side, aus der Nähe (`116-news-*.png`) gut zu erkennen.

Nach Task 118: Süd 3 (Flatiron Building 8 %, Metropolitan Life Tower 6 %, New York Life Building 2 %; One WTC, Brücken weiter im Dunst), Untergrenze Süd 3. Bilder `118-met-*.png` und `118-nylife-nah.png`.

Nach Task 119: Nord 3 (Chrysler Building 8 %, Rockefeller Center 18 %, Bank of America Tower 5 %; Central Park 94 % im Dunst), Untergrenze Nord 3. Bilder `119-boa-*.png`.
