# 157: Dinge zum Festhalten (`?halt=b`)

Stand 2026-12-08, `src/world/holds.js`. Standard unverändert.

## Wo etwas steht
Regel: Entlang der Wege beider Strecken (gerade Linien von Ziel zu Ziel) muss im Umkreis von 75 m (waagerecht) ein Anker ab 40 m Höhe liegen. Wo keiner ist, kommt ein Ding dazu.

| Art | Anzahl | z (Süden) |
|---|---|---|
| Baukran | 4 | 2184, 2438, 2632, 2954 |
| Wasserturm | 1 | 2539 |
| Heißluftballon | 2 | 2731, 2830 |

Alle sieben liegen auf „Downtown lang“, in der Lücke aus Task 144/158. **„Midtown kurz“ bekommt nichts:** Nach dieser Regel gibt es dort keine Lücke.

## Bot-Ankünfte Downtown, vorher / nachher
`VERSATZ=<Satz> [HALT=b] node scripts/bot-routes.mjs 600 downtown`, Sitzung 1:

| Startwertsatz | Ziele | angekommen (von 601) | Bestzeit |
|---|---|---|---|
| 0 | 3/3 → 3/3 | 178 → 178 | 627,2 → 627,2 s |
| 100000 | 3/3 → 3/3 | 116 → 113 | 591,0 → 633,6 s |
| 200000 | 2/3 → 2/3 | 0 → 0 | – |

Den Bots helfen die neuen Dinge nicht (der Satz 200000 scheitert wie vorher; er fällt weiter westlich, siehe `158-mastluecke.md`). Ob sie beim Spielen helfen, ist nicht gemessen.

## Bilder
`157-halt-weit.png`, `157-halt-mittel.png`, `157-halt-nah.png`
