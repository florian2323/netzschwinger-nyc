# 143: Vergleichsbasis, heutiger Standard auf Midtown und Downtown

Gemessen: `VERSATZ=<Zahl> node scripts/bot-routes.mjs 600 <Strecke>`, ohne `TUNE` und `DACH`. Werte unter `TUNE=93` aus 137, 140, 141 und 142. „–“ = nicht gemessen oder keine Ankunft.

| Strecke | Startwertsatz | Fassung | Sitzung 1: Ziele | zuerst in Versuch | angekommen (von 601) | Bestzeit | Sitzung 2: Ziele |
|---|---|---|---|---|---|---|---|
| downtown | 0 | **heute** | 3/3 | 13, 281, 338 | 178 | 627,2 s | 3/3 |
| downtown | 0 | 93, Regel aus | 3/3 | 9, 187, 548 | 32 | 876,2 s | 3/3 |
| downtown | 0 | 93, Regel an | 2/3 | 9, 13 | 0 | – | 2/3 |
| downtown | 100000 | **heute** | 3/3 | 13, 249, 378 | 116 | 591,0 s | 3/3 |
| downtown | 100000 | 93, Regel aus | 2/3 | 12, 397 | 0 | – | 2/3 |
| downtown | 100000 | 93, Regel an | 3/3 | 12, 20, 376 | 117 | 744,4 s | 3/3 |
| downtown | 200000 | **heute** | 2/3 | 11, 94 | 0 | – | 2/3 |
| downtown | 200000 | 93, Regel aus | 1/3 | 12 | 0 | – | 1/3 |
| downtown | 200000 | 93, Regel an | 2/3 | 8, 16 | 0 | – | 3/3 (794,1 s) |
| midtown | 0 | **heute** | 4/4 | 287, 407, 423, 441 | 100 | 428,3 s | 4/4 |
| midtown | 0 | 93, Regel aus | 2/4 | 169, 508 | 0 | – | 4/4 |
| midtown | 0 | 93, Regel an | 4/4 | 132, 331, 358, 380 | 123 | 1307,7 s | – |
| midtown | 100000 | **heute** | 4/4 | 26, 244, 268, 272 | 190 | 355,9 s | 4/4 |
| midtown | 100000 | 93, Regel an | 4/4 | 294, 383, 400, 402 | 110 | 457,1 s | – |
| midtown | 200000 | **heute** | 4/4 | 17, 389, 465, 470 | 53 | 528,6 s | 4/4 |
| midtown | 200000 | 93, Regel an | 4/4 | 250, 376, 389, 391 | 111 | 766,3 s | – |

## Folgerung
- **Downtown:** 93 schneidet schlechter ab. Heute 3/3 in zwei von drei Sätzen, unter 93 (mit oder ohne Regel) in je einem von drei. Auch heute ist die Strecke nicht sicher (Satz 200000: 2/3).
- **Midtown:** heute 4/4 in drei von drei Sätzen. 93 ohne Regel ist schlechter (2/4, nur ein Satz gemessen); mit der Messregel `DACH=1` ebenfalls 4/4, aber in allen drei Sätzen mit längerer Bestzeit.
- Drei Sätze sind eine kleine Stichprobe. Gemessen sind Bots, nicht das Spielgefühl.
