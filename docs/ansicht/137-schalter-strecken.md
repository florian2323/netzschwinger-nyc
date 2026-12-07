# 137: Strecken mit allen neuen Schwung-Schaltern

Messung mit `node scripts/bot-routes.mjs 600 [Strecke]`, je einmal Standard, einmal `TUNE=93 node scripts/bot-routes.mjs 600 [Strecke]`.
`TUNE=93` = `flow=false`, `carry=false` (kein Ausrichten, kein Weiterdrehen), `abprall=d`, `wand=b`, `ecke=b`, `schweben=b`, `seil=b`.
Gleiche Versuchszahl (600), gleiche Zufallswerte, sechs Bots mit gemeinsamem Wissen. Einzelmessung je Zelle (kein Mittel über Startwerte).

| Strecke | Fassung | Sitzung 1: Ziele | zuerst in Versuch | angekommen | beste Zeit | Sitzung 2: Ziele |
|---|---|---|---|---|---|---|
| kurz | Standard | 2/2 | 81, 102 | 254 von 601 | 260,9 s | 2/2 (Versuch 6) |
| kurz | TUNE=93 | 2/2 | 45, 50 | 321 von 601 | 203,7 s | 2/2 (Versuch 6) |
| midtown | Standard | 4/4 | 287, 407, 423, 441 | 100 von 601 | 428,3 s | 4/4 (Versuch 6) |
| midtown | TUNE=93 | **2/4** | 169, 508 | **0 von 601** | – | 4/4 (Versuche 6, 6, 44, 84), 1 von 85 angekommen, 457,1 s |
| downtown | Standard | 3/3 | 13, 281, 338 | 178 von 601 | 627,2 s | 3/3 (Versuch 6) |
| downtown | TUNE=93 | 3/3 | 9, 187, 548 | 32 von 601 | 876,2 s | 3/3 (Versuch 6) |

## Urteil
- Die Bots schaffen mit allen Schaltern auf allen drei Strecken alle Ziele, aber auf Midtown erst in der zweiten Sitzung (mit dem Wissen der ersten).
- **Midtown muss neu lernen**: ohne Vorwissen kommt in Sitzung 1 keiner an, nur 2 von 4 Zielen. Wo ein Test Midtown in einer Sitzung verlangt, wird er mit 93 rot.
- **Downtown** wird deutlich langsamer (876 statt 627 s) und kaum noch ein Versuch kommt an (32 statt 178); ein Test mit der Zeitgrenze 900 s liegt knapp.
- **Kurz** wird besser (203,7 statt 260,9 s).
- Voraussichtlich bleiben die Strecken-Tests also nicht grün, ohne dass Midtown (und knapp Downtown) beim Einführen von 93 neu gelernt und die Zeitgrenzen geprüft werden. Das ist Stoff für einen Task nach Florians Freigabe von 93.
