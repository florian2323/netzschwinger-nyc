# 142: Downtown unter `TUNE=93`, warum Ziel 3 fehlt

Gemessen: `TRACE=2 TUNE=93 DACH=<0|1> VERSATZ=<Zahl> node scripts/bot-routes.mjs 600 downtown` (`TRACE=2` neu: alle Versuchsenden nach Ziel 2, jede Höhe, mit Zahl der Regel-Griffe). Ziel 2 = Flatiron, Ziel 3 = One World Trade Center; z wächst nach Süden.

## (a) Wo die Versuche nach Ziel 2 mit Regel enden (Startwertsatz 0, Sitzung 1)

Beispiele aus den häufigsten Zellen (100 m). „v“: Mittel der letzten 10 s / der letzten 1 s.

| Zelle (x, z) | Enden dort | Ende (x, Höhe, z) | v (m/s) | Regel in den letzten 10 s | Einordnung |
|---|---|---|---|---|---|
| -100, 2000 | 189 | -19, 0, 2064 | 18,8 / 13,5 | ja (1×) | nach Absprung vom Dach später Sturz auf die Straße |
| 0, 2100 | 135 | 67, 0, 2127 | 16,8 / 35,7 | nein | freier Sturz im Flug |
| 0, 2000 | 99 | 57, 0, 2054 | 13,9 / 30,8 | nein | Sturz, 32 % der Zeit an der Wand |
| -100, 2300 | 27 | -83, 0, 2333 | 16,5 / 13,6 | ja (1×) | Sturz auf die Straße |
| -100, 2100 | 21 | -2, 0, 2125 | 16,5 / 20,8 | ja (2×) | Sturz auf die Straße |
| 0, 2300 | 19 | 67, 0, 2343 | 12,9 / 21,2 | ja (2×) | Sturz auf die Straße |

Gesamt: 583 Enden, davon 564 am Boden. In 394 griff die Regel in den letzten 10 s (385 davon am Boden). Nur 12 Enden mit 3 s Stillstand.

- Keine Sackgasse auf dem Dach: die Versuche enden fast alle mit einem Sturz, 2,0 bis 2,3 km südlich in z, weit vor dem One World Trade Center (ohne Regel enden die meisten bei z ≈ 4500).
- Die Regel greift dort oft, aber 189 Enden kommen ohne sie in den letzten 10 s aus. Wie viele Sekunden zwischen Griff und Sturz liegen, ist nicht gemessen; dass die Regel die Ursache ist, ist damit **nicht belegt**.

## (b) Drei Startwertsätze, Regel aus und an

| Startwertsatz | Regel | Sitzung 1: Ziele | zuerst in Versuch | angekommen (von 601) | Bestzeit | Sitzung 2: Ziele |
|---|---|---|---|---|---|---|
| 0 | aus | 3/3 | 9, 187, 548 | 32 | 876,2 s | 3/3 |
| 0 | an | 2/3 | 9, 13 | 0 | – | 2/3 |
| 100000 | aus | 2/3 | 12, 397 | 0 | – | 2/3 |
| 100000 | an | 3/3 | 12, 20, 376 | 117 | 744,4 s | 3/3 |
| 200000 | aus | 1/3 | 12 | 0 | – | 1/3 |
| 200000 | an | 2/3 | 8, 16 | 0 | – | 3/3 (794,1 s) |

## Folgerung
Weder mit noch ohne Regel schafft Downtown unter `TUNE=93` in allen drei Sätzen 3/3 unter 900 s (je 1 von 3 in Sitzung 1). Die Strecke ist unter 93 auch ohne Regel wacklig; das 3/3 aus 137 und 141 war ein günstiger Startwertsatz. Die Regel wurde nicht geändert.
