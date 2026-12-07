# 144: Downtown im heutigen Standard, warum Satz 200000 Ziel 3 verfehlt

Gemessen am 2026-12-07, Bot unverändert, ohne `TUNE` und `DACH`:

```
TRACE=2 VERSATZ=200000 node scripts/bot-routes.mjs 600 downtown
VERSATZ=300000 node scripts/bot-routes.mjs 600 downtown
VERSATZ=400000 node scripts/bot-routes.mjs 600 downtown
```

## Ergebnis je Startwertsatz

| Startwertsatz | Sitzung 1: Ziele | zuerst in Versuch | angekommen (von 601) | Bestzeit | Sitzung 2: Ziele | gespeicherte Abschnitte (S1 / S2) |
|---|---|---|---|---|---|---|
| 200000 | 2/3 | 11, 94 | 0 | – | 2/3 | 6 / 6 |
| 300000 | 2/3 | 10, 401 | 0 | – | 2/3 | 9 / 12 |
| 400000 | 1/3 | 20 | 0 | – | 1/3 | 1 / 1 |

Zusammen mit 143 (Sätze 0 und 100000: 3/3): Downtown schafft heute **2 von 5** Sätzen. 400000 kommt nicht einmal zum Flatiron (Ziel 2); wo es dort hängt, ist nicht gemessen.

## Wo die Versuche nach Ziel 2 enden (Satz 200000, Sitzung 1, 502 Enden)

| Art | Anzahl |
|---|---|
| auf der Straße (y < 3 m) | 475 |
| 3 bis 34 m | 26 |
| ab 35 m | 1 |
| davon still am Seil oder Haus (3 s regungslos) | 27 |

- **Häufung:** 426 von 502 (85 %) enden im Feld x −300 bis −100, z 2200 bis 2400. 192 enden auf denselben Metern (−151, 0, 2263).
- Dieser häufigste Fall: freier Fall ohne Seil (letzte Sekunde 36,5 m/s, kein Wandkontakt in den letzten 10 s).
- Im ersten Fünftel der Enden liegen 27 von 100 bei z 2200 bis 2400, danach fast alle: die Suche rückt bis dorthin vor und bleibt.
- Ziel 3 (One World Trade Center) liegt bei z 4569, von dort noch rund 2,3 km.

## Masten entlang des Wegs (Streifen x −300 bis 0)

| z (je 200 m) | 1500 | 1700 | 1900 | 2100 | **2300** | **2500** | 2700 | 2900 | 3100 |
|---|---|---|---|---|---|---|---|---|---|
| Masten | 87 | 44 | 34 | 54 | **10** | **5** | 31 | 109 | 93 |

## Ursache
- **Belegt:** Die Versuche häufen sich unmittelbar vor und am Anfang eines 400 m langen Stücks mit sehr wenigen Masten (15, in den 400 m davor 88, danach 140).
- **Offen (Vermutung):** Dass die Mastlücke der Grund ist. Nicht gemessen ist, ob beim Fall wirklich kein Mast in Reichweite war oder der Bot nicht geschossen hat, und welchen Weg die erfolgreichen Sätze 0 und 100000 hier nehmen. Das klärt Task 158 (zuerst als 153 vergeben, doppelt).
- Die gespeicherten Abschnitte wachsen bei 200000 in Sitzung 2 nicht: von dort entsteht kein neuer Zwischenstand. Ob 151 (Zurückgehen bei Stillstand) hilft, ist nicht gemessen.
