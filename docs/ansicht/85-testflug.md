# Testflug-Paket Schwingen (Task 85)

Feste Lagen mit der echten Physik, `tests/swing-probe.test.js` (dort `TABELLE=1` für die Einzelwerte). Die Tasks 86–93 schreiben hier eine Spalte bzw. Tabelle je Stand fort.

**Symptome** (je Flug ja/nein):
- **Festhängen:** waagerechtes Tempo fällt in 0,5 s um mehr als die Hälfte (nur wenn vorher mindestens 5 m/s).
- **Herumreißen:** Flugrichtung dreht in 0,5 s um mehr als 10°, ohne neues Seil (über 1 m/s; keine Seitwärtstaste).
- **Schweben:** am Seil länger als 1 s unter 2 m/s, nicht auf einem Dach.

**Lagen:**
- **Blockecke** (39): nach Norden an der Südostecke eines Blocks, Tempo 15/25/35 m/s, ohne Seil und Tasten. Versatz 0–3 m in 0,25-m-Schritten = so weit liegt die **Mitte** der Figur hinter der Hausflucht (bei 0 ragt der Körper schon 0,3 m hinein).
- **Wandtreffer** (27): flache Wand, 5°–85° zur Wand in 10°-Schritten, drei Tempi, ohne Seil und Tasten.
- **Kreuzung** (10): 5th Avenue geradeaus über 5 Querstraßen, Seil automatisch am Mast, nur W.
- **Seil durchs Haus** (1): Haus 20×20×100 m, Anker 1 m vor der Westwand auf 90 m, Figur 4 m vor der Ostwand auf 60 m, 6 s.

## Stand vor Task 86 (2026-12-05)

Zahl der Flüge mit Symptom, in Klammern der schlimmste Wert.

| Lage | Flüge | Festhängen | Herumreißen | Schweben |
|---|---|---|---|---|
| Blockecke | 39 | 39 (100 %) | 0 (0°) | 0 |
| Wandtreffer | 27 | 6 (91 %) | 21 (81°) | 0 |
| Kreuzung | 10 | 0 (17 %) | 0 (0°) | 0 |
| Seil durchs Haus | 1 | 0 | 0 | 1 (6,0 s) |

- **Blockecke:** In allen 39 Flügen bleibt die Figur stehen, auch beim kleinsten Versatz: Die Wand voraus zählt als frontal.
- **Wandtreffer:** Festhängen nur bei 75° und 85°. Herumreißen ab 25°.

| Anflug zur Wand | 5° | 15° | 25° | 35° | 45° | 55° | 65° | 75° | 85° |
|---|---|---|---|---|---|---|---|---|---|
| Tempo danach (vom Anflugtempo) | 100 % | 100 % | 100 % | 100 % | 100 % | 91 % | 74 % | 41 % | 9 % |
| natürliches Rutschen (cos, gerechnet) | 100 % | 97 % | 91 % | 82 % | 71 % | 57 % | 42 % | 26 % | 9 % |

**Grenze der Messung:** Wer eine Wand trifft und an ihr weiterrutscht, fliegt danach parallel zu ihr, die Richtung dreht also immer um etwa den Anflugwinkel. Die Zahl „Herumreißen“ bei Wandtreffern ändert sich deshalb kaum, wenn nur der Extraschub entfällt (Task 86); den Unterschied zeigt „Tempo danach“.

## Task 86: `?wand=b`, kein Extraschub (2026-12-05)

Nur als Schalter; der Standard ist unverändert (Tabellen oben).

| Lage | Flüge | Festhängen | Herumreißen | Schweben |
|---|---|---|---|---|
| Blockecke | 39 | 39 (100 %) | 0 (0°) | 0 |
| Wandtreffer | 27 | 9 (91 %) | 21 (81°) | 0 |
| Kreuzung | 10 | 0 (17 %) | 0 (0°) | 0 |
| Seil durchs Haus | 1 | 0 | 0 | 1 (6,0 s) |

| Anflug zur Wand (25 m/s) | 5° | 15° | 25° | 35° | 45° | 55° | 65° | 75° | 85° |
|---|---|---|---|---|---|---|---|---|---|
| Tempo danach, Standard | 100 % | 100 % | 100 % | 100 % | 100 % | 91 % | 74 % | 41 % | 9 % |
| Tempo danach, `?wand=b` | 100 % | 97 % | 91 % | 82 % | 71 % | 57 % | 42 % | 26 % | 9 % |

Festhängen steigt von 6 auf 9: Bei 65° nimmt schon das natürliche Rutschen 58 % des Tempos.


## Task 95: Einholen mit Kollision (2026-12-05)

Standard und `?wand=b` unverändert (alle Werte oben): Keine Lage des Pakets holt ein. Eigene Lagen in `tests/reel-wall.test.js` (20 an Kanten, Ecken und Treppenfassaden, fünfmal Leertaste): vorher steckt die Figur in 17 davon länger als zwei Physikschritte in einem Quader, nachher in keiner.

## Task 87: `?ecke=b`, Achteck-Polster an Ecken (2026-12-05)

Nur als Schalter; Standard und `?wand=b` unverändert. Breite der Schräge: 1,5 m (`CORNER_CUT`, Ausgangswert beibehalten).

| Lage | Flüge | Festhängen | Herumreißen | Schweben |
|---|---|---|---|---|
| Blockecke | 39 | 18 (100 %) | 0 (0°) | 0 |
| Wandtreffer | 27 | 6 (91 %) | 21 (81°) | 0 |
| Kreuzung | 10 | 0 (17 %) | 0 (0°) | 0 |
| Seil durchs Haus | 1 | 0 | 0 | 1 (6,0 s) |

- **Blockecke:** Festhängen 39 → 18. Die 21 Flüge mit Versatz 0–1,5 m kommen vorbei, die 18 mit 1,75–3 m treffen die Wand (so gewollt).
- **Herumreißen** an der Blockecke war schon vorher 0 und bleibt 0.
- Weitere Lagen (schräger Anflug, Treppenfassade, enge Gasse) in `tests/corner.test.js`.

## Task 88: `?schweben=b`, nie in der Luft schweben (2026-12-05)

Nur als Schalter; Standard und die anderen Schalter unverändert. Regel: Läuft das Seil durch ein Haus und ist man 0,5 s (`STALL_TIME`) langsamer als 2 m/s (`STALL_SPEED`, die Grenze dieses Pakets für „Schweben“), löst es sich.

| Lage | Flüge | Festhängen | Herumreißen | Schweben |
|---|---|---|---|---|
| Blockecke | 39 | 39 (100 %) | 0 (0°) | 0 |
| Wandtreffer | 27 | 6 (91 %) | 21 (81°) | 0 |
| Kreuzung | 10 | 0 (17 %) | 0 (0°) | 0 |
| Seil durchs Haus | 1 | 0 | 0 | 0 (0,5 s) |

**„Im Gebäude“:** Die Figur selbst steckte in keinem Schritt in einem Quader (Strecken- und Inselflüge im Standard, 6 Bots je 120 s mit und ohne Schalter). Die Kamera der Hinter-Sicht (Taste V) kann dagegen im Haus liegen: Figur mit dem Rücken zur Wand, Kamera 0,49 m darin (Task 96).

## Task 90: `?abprall=d`, fester kleiner Abstoß (2026-12-05)

Nur als Schalter; Standard und die anderen Schalter unverändert. Regel: Wer in der Luft eine Wand berührt, wird immer mit 0,5 m/s (`PUSH_STAND`) von ihr gelöst. Standard: je nach Tempo entlang der Wand 0,5 bis 2 m/s (höchstens 15° von der Wand weg).

„alle b“ = `?wand=b&ecke=b&schweben=b`, der Stand nach Task 88.

| Lage | Flüge | Festhängen: Standard / `d` | Herumreißen: Standard / `d` | Schweben: Standard / `d` |
|---|---|---|---|---|
| Blockecke | 39 | 39 / 39 | 0 / 0 | 0 / 0 |
| Wandtreffer | 27 | 6 / 6 | 21 / 21 | 0 / 0 |
| Kreuzung | 10 | 0 / 0 | 0 / 0 | 0 / 0 |
| Seil durchs Haus | 1 | 0 / 0 | 0 / 0 | 1 / 1 |

| Lage | Flüge | Festhängen: alle b / mit `d` | Herumreißen: alle b / mit `d` | Schweben: alle b / mit `d` |
|---|---|---|---|---|
| Blockecke | 39 | 18 / 18 | 0 / 0 | 0 / 0 |
| Wandtreffer | 27 | 9 / 9 | 21 / 21 | 0 / 0 |
| Kreuzung | 10 | 0 / 0 | 0 / 0 | 0 / 0 |
| Seil durchs Haus | 1 | 0 / 0 | 0 / 0 | 0 / 0 |

- Abprall-Test (`tests/bounce.test.js`, Grenze wie Task 67): mit `d` kein überraschender Anflug, weder an der flachen Wand (größter Winkel 30°, genau an der Grenze) noch an Ecke und echten Fassaden (höchstens 25°).
- Die Zählwerte sind gleich: Das Paket zeigt keinen Unterschied zwischen beiden Regeln, es belegt nur „nicht schlechter“. Ob man mit `d` an Wänden eher klebt, ist nicht gemessen und von niemandem gespielt.

## Task 92: `?seil=b`, Seil um Hauskanten im Spiel (2026-12-05)

Nur als Schalter; Standard und die anderen Schalter unverändert.

| Lage | Flüge | Festhängen: `seil=b` / alle b mit `seil` | Herumreißen: `seil=b` / alle b mit `seil` | Schweben: `seil=b` / alle b mit `seil` |
|---|---|---|---|---|
| Blockecke | 39 | 39 / 18 | 0 / 0 | 0 / 0 |
| Wandtreffer | 27 | 6 / 9 | 21 / 21 | 0 / 0 |
| Kreuzung | 10 | 0 / 0 | 0 / 0 | 0 / 0 |
| Seil durchs Haus | 1 | 0 / 0 | 0 / 0 | 1 / 0 |

- Die Zählwerte sind dieselben wie ohne `seil`. Das Paket hat keine Lage, in der sich ein Seil erst im Flug um eine Ecke legt; bei „Seil durchs Haus“ läuft das Seil schon beim Start durchs Haus, dort legt sich nichts um eine Kante (`schweben=b` wird also weiter gebraucht).
- Bots in der Stadt (`tests/wrap.test.js`, 3 Bots je 60 s mit `seil=b`): 552 Schritte mit Knick, kein Fehler, in den Stichproben (alle 0,1 s) nie in einem Quader.
- Bild: `docs/ansicht/92-seil-ecke.png` (Faden knickt an der Hausecke).
