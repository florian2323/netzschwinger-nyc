# 198: Bot lässt auf dem Dach das Seil los (Standard)

Gemessen am 2026-12-09 und 2026-12-10. „Vorher“ = ohne die Regel (`DACH=0`), „nachher“ = neuer Standard (`roofRelease: true` in `src/game/bot.js`).

## Downtown, 3 Bots, Standard-Steuerung des Spiels

```
DACH=0 node scripts/downtown-suche.mjs <Satz> 600   # vorher
node scripts/downtown-suche.mjs <Satz> 600          # nachher
```

Die Zahlen stammen aus Task 152 (`152-downtown-suche.md`): Die Regel war dort als Messoption derselbe Code. Neu nachgerechnet wurde nur Satz 400000 mit 100 Versuchen; er trifft die Werte von 152 (Ziele zuerst in Versuch 4, 17).

| Satz | vorher: Ziele (zuerst in Versuch) | nachher: Ziele (zuerst in Versuch) |
|---|---|---|
| 0 | 2/3 (2, 165) | 2/3 (1, 11) |
| 100000 | 2/3 (Ziel 2: 35) | 2/3 (1, 9) |
| 200000 (500 Versuche) | 2/3 (Ziel 2: 50) | **3/3** (1, 5, 97) |
| 300000 | 2/3 (Ziel 2: 38) | 2/3 (3, 4) |
| 400000 (nachher 400 Versuche) | 1/3 | **2/3** (4, 17) |

Kein Satz verliert ein Ziel.

## Kurz und Midtown, 6 Bots, `TUNE=93`

```
DACH=0 TUNE=93 node scripts/bot-routes.mjs 600 kurz   # vorher
TUNE=93 node scripts/bot-routes.mjs 600 kurz          # nachher
```

| Strecke | | Sitzung 1: Ziele (zuerst in Versuch) | angekommen | beste Zeit | Sitzung 2 |
|---|---|---|---|---|---|
| kurz | vorher | 2/2 (36, 55) | 272 von 601 | 195,2 s | 2/2 (6, 6) |
| kurz | nachher | 2/2 (27, 41) | 282 von 601 | 183,3 s | 2/2 (6, 6) |
| midtown | vorher und nachher | **nicht gemessen** | | | |

Midtown: Beide Läufe wurden nach 2 Stunden an der Zeitgrenze abgebrochen, ohne Ausgabe. Ob die Regel dort unter `TUNE=93` hilft oder schadet, ist offen.

## Prüfungen

`npm run check` grün (485 bestanden, 3 übersprungen). `npm run check:bots` grün (17 bestanden, 5 übersprungen); die Streckenflüge dort nutzen noch die alte Steuerung (Task 197).

## Offen

Task 142 hatte mit der Regel auf Downtown (6 Bots, Satz 0) Ziel 3 verloren. Dieser Fall wurde nicht nachgemessen.
