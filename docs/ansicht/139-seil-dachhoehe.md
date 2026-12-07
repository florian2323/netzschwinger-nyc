# 139: Midtown unter TUNE=93 – was geschieht am Seil auf Dachhöhe?

Messung: `TRACE=1 TUNE=93 node scripts/bot-routes.mjs 600 midtown` und dasselbe mit `OHNE=seil` (neue Option `TRACE=1` in `scripts/bot-routes.mjs`; sie zeichnet je Bot die letzten 10 s auf und druckt eine Zeile, wenn ein Versuch nach Ziel 2 in mindestens 35 m Höhe endet). Gleiche Zufallswerte wie in 137/138; Sitzung 1 liefert wieder 2/4 (TUNE=93) und 4/4 (OHNE=seil).

## Befund
Die Versuche enden **nicht in der Luft**. Die Figur steht auf einem Dach (Höhe 46 m = Dachhöhe, senkrechte Geschwindigkeit genau 0), **das Seil ist noch dran**, und sie bewegt sich 3 s lang nicht. Der Bot wertet „Seil dran, regungslos“ als festgefahren (`STUCK = 3` s, `bot.still` zählt nur ohne Seil nicht) und beginnt neu. „Am Seil“ in 138 war also in Wahrheit „auf dem Dach, Seil nicht gelöst“.

Zählung der Versuchsenden nach Ziel 2 in mindestens 35 m Höhe (Sitzung 1 und 2 zusammen):

| Fassung | Enden | Dach, Seil dran, 3 s still | davon in 40–52 m | davon mit Wand ≥ 30 % der letzten 10 s | Sturz | Rest (Landungen, Zeit) |
|---|---|---|---|---|---|---|
| TUNE=93 | 129 | 97 (75 %) | 71 | 2 | 6 | 26 |
| TUNE=93 OHNE=seil | 237 | 109 (46 %) | 27 | 9 | 2 | 126 |

Keine einzige Einordnung „pendelt an Wand“ trägt (Wand selten), „Zeit abgelaufen“ gibt es nur im Rest. Der Unterschied: Mit `seil=b` (Seil wickelt sich um Kanten) steht die Figur dreimal so oft auf dem 46-m-Dach fest (71 gegen 27).

## Beispiele (TUNE=93, Zellen (300…400, −800))
| Ende (x, y, z) | Höhe in den letzten 10 s | mittlere Geschwindigkeit | Seillänge | Wand | letzte 1 s | Einordnung |
|---|---|---|---|---|---|---|
| 383, 46, −743 | 46–110 | 12,3 m/s | 140 | nein (0 %) | 0,0 m/s | hängt still (Dach, Seil dran) |
| 402, 46, −778 | 46–249 | 26,7 m/s | 106 | nein | 0,0 | hängt still (Dach, Seil dran) |
| 403, 46, −772 | 46–249 | 28,2 m/s | 151 | nein | 0,0 | hängt still (Dach, Seil dran) |
| 416, 48, −809 | 48–172 | 33,3 m/s | 111 | nein | 0,0 | hängt still (Dach, Seil dran) |
| 398, 46, −779 | 46–249 | 26,9 m/s | 103 | nein | 0,0 | hängt still (Dach, Seil dran) |
| 405, 46, −750 | 46–247 | 27,5 m/s | 148 | nein | 0,0 | hängt still (Dach, Seil dran) |
| 8, 62, −483 (Vergleich: Wand) | 62–73 | 5,0 m/s | 56 | ja (66 %) | 0,1 | pendelt an Wand (selten) |

Die Figur kommt meist im Sturz aus 249 m oder im Schwung (27–33 m/s) und setzt dann auf dem 46-m-Dach auf; das Seil bleibt gespannt oder schlaff hängen.

## Vergleich OHNE=seil
Ähnliche Enden, aber seltener am 46-m-Dach (27 von 237) und weit weniger „still mit Seil“ im Verhältnis (46 %). Beispiele: 532, 99, −710 (Dach 99 m, 3 s still, Seil dran), 354, 145, −588 (v 5,2 m/s, Wand 0 %). Das Muster „auf dem Dach mit Seil dran“ ist also kein Eigenfehler von `seil=b`, wird aber durch ihn häufiger.

## Spieler
Ein Spieler käme dort **sofort frei**: Loslassen (`release`, `src/main.js:134`) setzt das Seil auf `null`, ein neuer Schuss (`shoot`, `src/main.js:124`) ersetzt es; beides geht jederzeit, auch auf dem Dach. Das Festhängen betrifft die Bot-Regel (Seil dran = nicht „Dach“), nicht die Spielsteuerung. (Bild: `docs/ansicht/139-seil-dachhoehe.png`, Dach auf 46 m bei (383, 46, −743), Blick Richtung (300, −800); Ansicht aus dem Spiel ohne Seil, zeigt die Stelle.)

## Folgerung
Midtown scheitert unter TUNE=93 nicht an einem Seil in der Luft, sondern daran, dass der Bot auf dem 46-m-Dach mit noch gespanntem Seil stehen bleibt (3 s regungslos = Neuversuch); in `bot.js` ließe sich das mit „auf einem Dach stehend Seil lösen und abspringen“ beheben (nicht umgesetzt, nur gemessen).
