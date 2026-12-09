# 152: Downtown, warum die Suche vor Ziel 3 hängt

Gemessen am 2026-12-09. 3 Bots wie im Browser, Standard-Steuerung des Spiels (`tuneFrom` ohne Schalter), feste Startwertsätze, 600 Versuche, Bot unverändert:

```
node scripts/downtown-suche.mjs <Satz> 600          # Satz 0, 100000, 200000, 300000, 400000
DACH=1 node scripts/downtown-suche.mjs <Satz> 600   # Gegenprobe: Messoption roofRelease (Task 140)
```

Die zehn Läufe wurden nach 90 Minuten abgebrochen. Drei waren noch nicht fertig, für sie steht der letzte Zwischenstand (Versuche in Klammern).

## Standard

| Satz | Ziele | Ziel 2 zuerst in Versuch | Enden an der Front: Art | häufigstes Feld (x, z) | häufigste Stelle (x, y, z) |
|---|---|---|---|---|---|
| 0 | 2/3 | 165 | 434: Straße 342, Flug 35, Dach mit Seil 33, still am Seil 24 | 200, 3200: 125 | −11, 0, 1634 Straße ×29 |
| 100000 | 2/3 | 35 | 564: Straße 555, sonst 9 | 0, 2000: 541 | 127, 0, 2132 Straße ×122 |
| 200000 (500) | 2/3 | 50 | 449: Straße 326, Dach mit Seil 88, still am Seil 28, Flug 7 | 200, 2200: 181 | 200, 0, 2386 Straße ×83 |
| 300000 | 2/3 | 38 | 561: Straße 440, Dach mit Seil 106, Flug 12, still am Seil 3 | 0, 2000: 306 | 49, 0, 2155 Straße ×47 |
| 400000 | **1/3** | – | 594: **Dach mit Seil 594** | −400, 200: 594 | **−274, 152, 231 Dach mit Seil ×594** |

„Front“ = Versuche, die so viele Ziele hatten wie der Satz höchstens erreicht (bei 400000 also nach Ziel 1, sonst nach Ziel 2). Felder sind 200 × 200 m. „Flug“ = im Flug ohne Seil abgebrochen. **Kein Satz erreicht Ziel 3.**

## Gegenprobe mit `DACH=1`

| Satz | Ziele | Ziele zuerst in Versuch | Enden an der Front: Art |
|---|---|---|---|
| 0 | 2/3 | 1, 11 (ohne: 2, 165) | 588: Straße 546, Flug 31, still 11 |
| 100000 | 2/3 | 1, 9 | 590: Straße 584, still 4, Flug 2 |
| 200000 (500) | **3/3** | 1, 5, 97 | – (Ziel 3 erreicht) |
| 300000 | 2/3 | 3, 4 | 595: Straße 426, still am Seil 159, sonst 10 |
| 400000 (400) | **2/3** | 4, 17 | 382: Straße 341, Flug 30, still am Seil 11 |

## Ursache: Der Bot steht mit gespanntem Seil auf einem Dach und lässt nicht los

- Satz 400000 ist das Bild aus dem Browser (Task 133, Lauf 3: Ziel 1, nie weiter). Nachverfolgt: Direkt nach Ziel 1 schießt der Bot, 0,1 s später steht er auf dem 152-m-Dach (`nyc1088841`), das Seil hängt noch. 3 s später endet der Versuch wegen Stillstand (`STUCK = 3` in `src/game/bot.js`). Von selbst lässt er erst nach 4 s los (`MAX_HOLD = 4`).
- Zwischen Schuss und Abbruch wirkt keine neue Einstellung mehr, deshalb enden die Versuche aller drei Bots an derselben Stelle (aus dem Code geschlossen, passend zu 594 von 594).
- Mit `DACH=1` kommt derselbe Satz in Versuch 17 zu Ziel 2.
- Dasselbe Hängen hatte Task 139 für Midtown unter `TUNE=93` gefunden. Seit Task 93 ist diese Steuerung Standard. Task 142 hatte mit der Regel auf Downtown (6 Bots, Satz 0) Ziel 3 verloren; hier verliert kein Satz ein Ziel.

## Was die Regel nicht löst

Vier von fünf Sätzen erreichen auch mit `DACH=1` Ziel 3 nicht. Dort enden die Versuche überwiegend auf der Straße, oft bei z 2100 bis 2400, dem Stück mit wenigen Masten aus 144 und 158. Ob Umsehen hilft, misst Task 164. Nicht untersucht: die Stürze weiter südlich (z um 3200) und „still am Seil“ bei −163, 24, 3313.

**Vorschlag:** Task 198 (Dach-Regel unter der Standard-Steuerung zum Bot-Standard machen).
