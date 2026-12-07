# 141: Dach-Regel unter `TUNE=93`, Downtown und weitere Startwertsätze

Gemessen: `TRACE=1 TUNE=93 DACH=<0|1> VERSATZ=<Zahl> node scripts/bot-routes.mjs 600 <Strecke>`. Startwertsatz 0 = wie in 137 bis 140. Enden: Versuchsenden nach Ziel 2 in ≥ 35 m Höhe, Sitzung 1.

| Strecke | Startwertsatz | Regel | Sitzung 1: Ziele | zuerst in Versuch | angekommen (von 601) | Bestzeit | Enden | davon „still auf Dach mit Seil“ |
|---|---|---|---|---|---|---|---|---|
| downtown | 0 | aus | 3/3 | 9, 187, 548 | 32 | 876,2 s | 147 | 17 |
| downtown | 0 | an | **2/3** | 9, 13 | 0 | – | 0 | 0 |
| midtown | 0 (aus 140) | an | 4/4 | 132, 331, 358, 380 | 123 | 1307,7 s | 197 | 1 |
| midtown | 100000 | an | 4/4 | 294, 383, 400, 402 | 110 | 457,1 s | 165 | 1 |
| midtown | 200000 | an | 4/4 | 250, 376, 389, 391 | 111 | 766,3 s | 156 | 0 |

## Befund
- **Midtown war kein Zufall:** mit der Regel 4/4 in drei von drei Startwertsätzen, 110 bis 123 Ankünfte. Die Bestzeit streut stark (457 bis 1308 s).
- **Downtown trägt die Regel nicht:** mit Regel nur 2/3, auch in Sitzung 2 (600 weitere Versuche); ohne Regel 3/3 in 876 s (wie in 137), nur 24 s unter der Zeitgrenze von 900 s.
- Offen: warum Downtown mit Regel am dritten Ziel scheitert (nach Ziel 2 endet kein Versuch in ≥ 35 m). Downtown ist nur mit einem Startwertsatz gemessen.
- Standard unverändert: ohne `VERSATZ` dieselben Startwerte wie vorher (`tests/bot-seeds.test.js`).
