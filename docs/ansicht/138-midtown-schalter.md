# 138: Midtown mit TUNE=93, je ein Schalter zurück auf alt

Messung: `TUNE=93 OHNE=<schalter> node scripts/bot-routes.mjs 600 midtown` (gleiche Zufallswerte wie in 137, sechs Bots, 600 Versuche, Einzelmessung je Zeile).
Sieben Läufe gleichzeitig. `OHNE=x` stellt nur x auf die alte Fassung zurück; alle anderen Schalter bleiben wie in `TUNE=93`.

| Fassung | Sitzung 1: Ziele | zuerst in Versuch | angekommen | beste Zeit |
|---|---|---|---|---|
| Standard (aus 137) | 4/4 | 287, 407, 423, 441 | 100 von 601 | 428,3 s |
| TUNE=93 (aus 137, hier wiederholt: gleich) | 2/4 | 169, 508 | 0 von 601 | – |
| OHNE=carry | 2/4 | 169, 508 | 0 von 601 | – (identisch zu 93: `carry` wirkt nur beim Spieler über `turn` in `src/main.js`, der Bot ruft `turn` nicht auf; für Bots wirkt der Schalter nicht, Richtigstellung Kontrolle bis d9c7cc4) |
| OHNE=abprall (alt statt `d`) | **4/4** | 317, 481, 526, 535 | 39 von 601 | 579,7 s |
| OHNE=ecke | **4/4** | 172, 537, 558, 559 | 32 von 601 | 933,6 s |
| OHNE=seil | **4/4** | 144, 330, 462, 475 | 78 von 601 | 569,7 s |
| OHNE=wand | 0/4 | – | 0 von 601 | – (Sitzung 2: 4/4, Versuche 266–462) |
| OHNE=flow (Ausrichten wieder an) | 0/4 | – | 0 von 601 | – (Sitzung 2: nur 1/4) |
| OHNE=schweben | 1/4 | 517 | 0 von 601 | – (Sitzung 2 nicht abgewartet, abgebrochen) |

## Wo enden Versuche nach Ziel 2 (TUNE=93, Zählung über beide Sitzungen, `STELLEN=1`)
Grobe Todesart aus dem Zustand vor dem Versuchsende, keine genaue Ursache.
- Häufigste Stelle: Zelle (300, −800) und (400, −800), **am Seil** (52 + 15 Versuche, z. B. bei 383, 46, −768 und 401, 46, −783, also auf Dachhöhe um 46 m); danach (200, −800) im Flug aus großer Höhe (11), (100, −900) im Flug (9).
- Straße/Sturz ist selten (4 + 4). Die Versuche enden also meist an einem Seil in 46 m Höhe, nicht im Fall.
- Bild: `docs/ansicht/138-ende-mittel.png`. Die Stelle wurde per `place` nicht in 46 m Höhe erreicht (Bild zeigt Straßenhöhe); das Bild zeigt nur die Gegend, nicht den Seil-Zustand.

## Folgerung
Midtown kostet unter TUNE=93 nicht ein einzelner Schalter, sondern die **Kombination**: Wird nur `abprall`, `ecke` oder `seil` auf alt zurückgestellt, kommen Ziel 3 und 4 wieder (4/4); `wand`, `flow` und `schweben` allein bringen nichts (0 bis 1 von 4), `carry` wirkt nicht. Die meisten Versuche enden nach Ziel 2 an einem Seil auf Dachhöhe; `seil=b` ist daher der erste Verdächtige (4/4 und die beste Ankunftszahl, 78), `ecke=b` macht die Strecke am meisten langsamer (933,6 s). Vorsicht: Einzelmessungen mit chaotischem Ablauf; die Reihenfolge der drei ist nicht belastbar, nur „diese drei hängen mit dran, die anderen nicht“.
