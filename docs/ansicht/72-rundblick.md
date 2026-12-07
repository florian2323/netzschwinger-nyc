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

## Abnahme Ziel 2 (Task 117, 2026-12-06): Bild gegen Test
Bilder `117-rundblick-nord.png`, `-ost.png`, `-sued.png`, `-west.png` (gleiche Aufnahme wie in 72, Stand nach Task 119). Ostbild und Westbild zusätzlich im Ausschnitt vergrößert angesehen. Zuordnung im Bild ist teils geraten (gekennzeichnet).

| Richtung | Test zählt | im Bild erkennbar | Urteil |
|---|---|---|---|
| Nord | 3 (Chrysler, Rockefeller, Bank of America) | Chrysler Building (rechts, Krone, klar); Central Park als grüne Fläche am Horizont (Test zählt ihn wegen 94 % Dunst nicht, im Bild aber sichtbar); der dunkelblaue Glasturm rechts der Mitte ist vermutlich Bank of America (geraten) | mindestens 2, erreicht |
| Ost | 3 (UNO, Daily News, Queensboro) | Daily News Building (schwarz-weiß gestreifte Platte links, klar); UNO-Scheibe in der Mitte am East River (grau, geraten, wenig Kontrast); Queensboro im Bild nicht zu erkennen | 2, knapp; schwächste Richtung im Bild |
| Süd | 3 (Flatiron, Metropolitan Life Tower, New York Life) | One WTC am Horizont (klar, blass); Metropolitan Life Tower (Turm mit Uhr und goldener Laterne, links der Mitte, klar); New York Life Building (goldene Stufenpyramide unten links, klar); Flatiron im Bild nicht zu erkennen | 3, erreicht |
| West | 2 (Madison Square Garden, Hudson Yards) | schlanke Hochhäuser in der Mitte (Hudson Yards, geraten); dunkles Dach links davon (Madison Square Garden, geraten); keines ist so unverwechselbar wie Chrysler oder One WTC | 2, knapp |

Abweichung Test gegen Bild: Test Ost 3, im Bild 2 (Queensboro bleibt im Dunst unlesbar, 59 %); Süd im Bild One WTC statt Flatiron. Kein neuer 🎨-Task: jede Richtung zeigt mindestens 2. Ost und West sind die schwächsten; will Florian dort mehr, wäre ein auffälliges Wahrzeichen der nächste Schritt (Ost: Roosevelt-Island-Seilbahn, West: Empire-Stadt-Schiffe an den Hudson-Piers, beides nicht geprüft).

## Nach Task 125 (2026-12-06)
West zählt jetzt 3 (Hudson Yards, Madison Square Garden, New Yorker Hotel; Test, Untergrenze West 3). Im neuen Bild `125-rundblick-west.png` fällt das rote Schriftband des New Yorker Hotels unten in der Mitte ohne Vergrößerung auf.

## Abnahme nach 125 und 126 (Task 127, 2026-12-07): Bild gegen Test
Bilder `127-rundblick-nord.png`, `-ost.png`, `-sued.png`, `-west.png` (Aufnahme wie in 117). Gezählt ist, was man ohne Vergrößerung erkennt.
Welches Bauteil wo im Bild liegt, ist diesmal aus der Kamera nachgerechnet (Wegwerf-Skript), nicht geraten.

| Richtung | Test zählt | im Bild erkennbar | nicht erkennbar | Urteil |
|---|---|---|---|---|
| Nord | 3 | Chrysler Building, Rockefeller Center (helle Scheibe in der Mitte), Central Park (grün mit Wasser) | Bank of America (blaugrauer Klotz links, unauffällig; 117 hatte den falschen Turm dafür gehalten) | 3, erreicht |
| Ost | 3 | UNO (helle Minzscheibe links, klein), Hängebrücke rechts am Horizont (Williamsburg, im Test im Südsektor) | Daily News (nur ein gestreiftes Stück zwischen Häusern), Queensboro (links, blass) | 2, Lücke: Task 145 |
| Süd | 3 | One WTC, Metropolitan Life Tower, New York Life Building | Flatiron, Brücken (blass) | 3, erreicht |
| West | 3 | New Yorker Hotel (rotes Band), Hudson Yards (höchster Turm der Gruppe, schwach) | Madison Square Garden (fast ganz verdeckt) | 2, Lücke: Task 146 |

Der Test zählt in Ost und West mehr als das Bild: er prüft nur, ob die Spitze frei, groß genug und nicht im Dunst ist, nicht ob die Form auffällt.

## Abnahme nach 145 und 146 (Task 147, 2026-12-07): Bild gegen Test
Bilder `147-rundblick-nord.png`, `-ost.png`, `-sued.png`, `-west.png` (Aufnahme wie in 127). Gezählt ist, was man ohne Vergrößerung erkennt;
die Bildpunkte für Ost und West sind aus der Kamera nachgerechnet (Wegwerf-Skript).

| Richtung | Test zählt | im Bild erkennbar | nicht erkennbar | Urteil |
|---|---|---|---|---|
| Nord | 3 | Chrysler Building, Rockefeller Center, Central Park, dazu Queensboro Bridge (rechts, dunkel; im Test im Ostsektor) | Bank of America (unauffällig) | 4, erreicht |
| Ost | 3 | Queensboro Bridge (links am Rand, angeschnitten), UNO (helle Scheibe, 117/335, klein), Williamsburg Bridge (rechts am Horizont, 932/264, sehr blass; wie in 127 mitgezählt; im Test im Südsektor) | Daily News (nur ein Stück zwischen Häusern) | 3, knapp erreicht |
| Süd | 3 | One WTC, Metropolitan Life Tower, New York Life Building | Flatiron, Brücken (blass) | 3, erreicht |
| West | 3 | Hudson Yards (weißer Balken der Plattform), New Yorker Hotel (rotes Band) | Madison Square Garden (465/473, fast ganz verdeckt) | 2, Lücke: Task 148 |

Ziel 2 ist damit noch nicht abgenommen: im Westen fehlt ein drittes Wahrzeichen.

## Nach Task 148 (2026-12-07): Ziel 2 erreicht
West im Bild jetzt 3: Hudson Yards (weißer Balken), New Yorker Hotel (rotes Band), The Spiral (schwarzer Turm mit grünem Band), Bild `148-rundblick-west.png`. Der Test zählt West 4 (Untergrenze 4).
Zusammen mit der Abnahme 147 (Nord 4, Ost 3 knapp, Süd 3) zeigt jede Richtung mindestens 3 erkennbare Wahrzeichen: **Ziel 2 erreicht.**

## Nach Task 149 (2026-12-07): Williamsburg Bridge im Ostbild
Aufnahme wie 147, Bilder `149-vorher-ost.png` und `149-rundblick-ost.png`. Gegen ein Bild ohne die Brücke (`scripts/bild-vergleich.mjs`, Fahrbahn, Seile und Geländer weggelassen, Turmquader bleiben):

| Stand | auffällige Pixel | mittlere Helligkeitsänderung | im Bild |
|---|---|---|---|
| vorher | 405 | 45 | sehr blass |
| nachher | 982 | 99 | dunkle Hängebrücke, ohne Vergrößerung erkennbar |

Ost zählt damit 3 (Queensboro, UNO, Williamsburg), nicht mehr nur knapp wegen dieser Brücke.
