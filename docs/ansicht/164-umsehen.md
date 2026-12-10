# 164: Bot sieht sich um, wenn er keinen Mast findet (Messoption)

Gemessen am 2026-12-10. Option `lookAround` in `src/game/bot.js`, Standard **aus**: Findet der Bot im Fallen länger als 1 s keinen Mast, zielt er auch 90°, 135° und 180° neben seine Richtung.

## Downtown, 6 Bots, 600 Versuche

```
VERSATZ=<Satz> node scripts/bot-routes.mjs 600 downtown             # ohne
UMSEHEN=1 VERSATZ=<Satz> node scripts/bot-routes.mjs 600 downtown   # mit
```

Sitzung 1:

| Satz | ohne: Ziele (zuerst in Versuch) | mit: Ziele (zuerst in Versuch) |
|---|---|---|
| 0 | 2/3 (8, 22) | 2/3 (6, 10) |
| 100000 | 2/3 (12, 18) | 2/3 (7, 8) |
| 200000 | 2/3 (9, 24) | 2/3 (9, 13) |

Sitzung 2 (mit dem gespeicherten Wissen):

| Satz | ohne | mit |
|---|---|---|
| 0 | 2/3 (6, 6) | nicht fertig geworden |
| 100000 | 2/3 (6, 6) | 2/3 (6, 6) |
| 200000 | **3/3** (6, 6, 265), 751,1 s | nicht fertig geworden |

## Ergebnis

- Mit Option kommt Ziel 2 in allen drei Sätzen früher (10, 8, 13 statt 22, 18, 24).
- Ziel 3 erreicht die Option in Sitzung 1 bei keinem Satz. Ob sie in Sitzung 2 den einen Erfolg ohne Option (Satz 200000) hält, ist offen.
- Daraus folgt nicht, dass sie Standard werden sollte. Sie bleibt aus.

## Nicht gemessen

Die zwölf Läufe (je sechs mit der alten und mit der heutigen Steuerung, drei gleichzeitig) wurden nach 2 Stunden an der Zeitgrenze abgebrochen. Mit `TUNE=93` liegen nur zwei Läufe **ohne** Option vor (Satz 0: 2/3 mit 6, 43; Satz 100000, Sitzung 1: 2/3 mit 18, 25). Wie die Option unter der heutigen Steuerung wirkt, ist damit offen.

## Ohne Option unverändert

`node scripts/bot-routes.mjs 30 downtown` mit `bot.js` vor und nach der Änderung: gleiche Zeilen (Sitzung 1: 8, 22; Sitzung 2: 6, 6). Test der Option: `tests/bot-umsehen.test.js`.
