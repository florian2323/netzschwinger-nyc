# 158: Downtown, ist die Mastlücke bei z 2300 bis 2700 der Grund?

Gemessen am 2026-12-08, Bot und Masten unverändert (nur Sitzung 1, 600 Versuche, Startwerte wie `scripts/bot-routes.mjs`):

```
VERSATZ=200000 node scripts/mast-gap.mjs 600
VERSATZ=0 node scripts/mast-gap.mjs 600
VERSATZ=100000 node scripts/mast-gap.mjs 600
```

## (a) War beim häufigsten Fall ein Mast in Reichweite?

Satz 200000, 192 gleiche Versuche: ohne Seil ab (−91, 62, 2263), 5,1 s Fall nach Westen bis zur Straße.

- Die ersten rund 3 s: **kein** sichtbarer Mast in Reichweite des automatischen Ankers (150 m, mindestens 5 m über dem Auge).
- Die letzten rund 2 s (ab 47 m Höhe): 4 bis 16 sichtbare Masten in Reichweite (41 von 103 Stichproben).
- Die Zielrichtung des Bots fand in **0 von 103** Stichproben einen davon: 341 von 363 Mast-Sichtungen lagen mehr als 90 Grad neben seiner Zielrichtung (also hinter ihm), 15 unter 35 Grad.

Also: Masten waren da, aber hinter dem Bot und spät. Er versucht es alle 0,15 s immer in dieselbe Richtung.

## (b) Wo queren die erfolgreichen Sätze?

| Satz | x bei z 2300 | bei z 2500 | bei z 2700 | Höhe an diesen Stellen |
|---|---|---|---|---|
| 0 (3/3 Ziele) | 442 | 435 | 364 bis 420 | 0 bis 24 m |
| 100000 (3/3 Ziele) | 341 | 358 | 331 | 10 bis 37 m |

Beide queren **450 bis 600 m weiter östlich** als die Stelle, an der Satz 200000 scheitert (x −150), und hängen dort fast lückenlos an Masten (alle 30 bis 80 m einer, Höhe 29 bis 65 m). Satz 200000 hat die Lücke in keinem Versuch überquert.

## Ergebnis

- Die Lücke ist **örtlich**: Sie gilt für den Streifen x −300 bis 0 (Tabelle in 144), nicht für die ganze Breite. Weiter östlich kommt man durch. Neue Masten braucht es dafür nicht.
- Sie ist beteiligt, aber nicht allein der Grund: Im Fall gab es noch Anker, nur nicht dort, wohin der Bot zielt.
- Vorschlag: am Bot ansetzen (Task 164), nicht an den Masten.
- **Offen:** ob ein Schuss nach hinten oder zur Seite den Bot wirklich weiterbringt, ist nicht gemessen.
