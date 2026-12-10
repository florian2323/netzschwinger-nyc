# Task 196: Wo die Bots auf „Brücken“ scheitern (2026-12-10)

Messung: `AB=1 STELLEN=1 node scripts/bot-routes.mjs <Versuche> bruecken`, 6 Bots, Standard-Steuerung. „Stand 3698 m“ ist ein festgehaltener Zwischenstand: so weit ist es von dort noch bis zum zweiten Ring (Williamsburg). Vom ersten Ring aus sind es rund 4,1 km Luftlinie.

## Enden nach Ziel 1 (Sitzung 1)

| | ohne Umsehen (600 Versuche) | mit Umsehen (300 Versuche) |
|---|---|---|
| Ziele | 1 von 4 | 1 von 4 |
| bester Zwischenstand | 3698 m | 2341 m |
| häufigste Endstelle (100-m-Zelle x,z) | 800,−300: 551 mal, Straße | 1500,800: 189 mal, Straße |
| zweithäufigste | je 1 mal | 1500,700: 96 mal, Straße |

Sitzung 2 (mit gespeichertem Wissen) endet in beiden Fällen an denselben Stellen und kommt nicht weiter.

## Erste Ursache: vor dem Bot hängt kein Mast

Zwei aufgezeichnete Versuche ohne Umsehen: Loslassen bei etwa 800, 131, −360, danach über 5 s kein Schuss, Fall bis auf die Straße bei 855, 0, −240. Masten gibt es dort (Tabelle unten), der Bot sucht aber nur in einem Kegel von ±35° nach vorn (`AUTO_CONE` in `src/player/web.js`). Mit Umsehen (`lookAround`: ohne Mast auch zur Seite und nach hinten) kommt er vorbei. Seit diesem Task ist das auf „Brücken“ an (`race.js`), auf den anderen Strecken nicht.

## Zweite Stelle: nach rund 1,8 km (offen, Task 202)

Halte entlang der Luftlinie Ring 1 → Williamsburg, 75 m beidseits (Geometrie aus `polePositions` und Turm-Halten):

| Meter ab Ring 1 | Halte | davon ab 40 m Höhe | höchster |
|---|---|---|---|
| 0–200 | 96 | 96 | 274 m |
| 400–600 | 43 | 34 | 158 m |
| 800–1000 | 52 | 52 | 98 m |
| 1200–1400 | 36 | 28 | 78 m |
| 1600–1800 | 11 | 11 | 128 m |
| **1800–2000** | **7** | **7** | **41 m** |
| 2000–2200 | 45 | 4 | 58 m |
| 2800–3000 | 10 | 8 | 128 m |
| 3200–3400 | 39 | 4 | 128 m |
| 3800–4000 | 11 | 4 | 128 m |

Die neue Endstelle (rund 1,75 bis 1,9 km) fällt mit dem dünnsten Stück zusammen. **Vermutet**, noch nicht per Flugaufzeichnung belegt: dort fehlen hohe Halte. Danach liegen die meisten Halte unter 40 m, ein Zwischenstand wird aber erst ab 60 m Flughöhe festgehalten (`MARK_HEIGHT` in `bot.js`); auch das kann später bremsen (vermutet).

## Rechenzeit

Mit Umsehen leben die Versuche länger: 500 Versuche passten nicht in 2 Stunden. Ein Streckentest für „Brücken“ ist auch bei Erfolg voraussichtlich zu langsam für die 900-s-Grenze (geschätzt).

## Nach Task 203: hohe Kräne (2026-12-10, #24)

13 Kräne mit 90 und 130 m (`HOLD_PATHS.brueckenhoch` in `src/world/holds.js`). Gezählt wie oben, 75 m beidseits der Luftlinie; keine Bot-Messung.

| Meter ab Ring 1 | Halte vorher → nachher | davon ab 60 m | höchster |
|---|---|---|---|
| 0–200 | 96 → 96 | 82 → 82 | 274 → 274 m |
| 200–400 | 93 → 93 | 51 → 51 | 170 → 170 m |
| 400–600 | 43 → 45 | 12 → 14 | 158 → 158 m |
| 600–800 | 34 → 34 | 5 → 5 | 91 → 91 m |
| 800–1000 | 52 → 52 | 26 → 26 | 98 → 98 m |
| 1000–1200 | 24 → 25 | 11 → 12 | 61 → 88 m |
| 1200–1400 | 36 → 37 | 4 → 5 | 78 → 88 m |
| 1400–1600 | 29 → 29 | 10 → 10 | 80 → 80 m |
| 1600–1800 | 11 → 11 | 6 → 6 | 128 → 128 m |
| **1800–2000** | **7 → 11** | **0 → 4** | **41 → 128 m** |
| 2000–2200 | 45 → 49 | 0 → 4 | 58 → 128 m |
| 2200–2400 | 59 → 61 | 1 → 3 | 90 → 128 m |
| 2400–2600 | 49 → 53 | 0 → 4 | 58 → 128 m |
| 2600–2800 | 16 → 16 | 5 → 5 | 68 → 68 m |
| 2800–3000 | 10 → 12 | 4 → 6 | 128 → 128 m |
| 3000–3200 | 11 → 13 | 1 → 3 | 128 → 128 m |
| 3200–3400 | 39 → 39 | 4 → 4 | 128 → 128 m |
| 3400–3600 | 85 → 85 | 2 → 2 | 88 → 88 m |
| 3600–3800 | 14 → 16 | 1 → 3 | 130 → 130 m |
| 3800–4000 | 11 → 11 | 4 → 4 | 128 → 128 m |
| 4000–Ende | 15 → 17 | 7 → 9 | 92 → 128 m |
