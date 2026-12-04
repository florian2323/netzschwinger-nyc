# Task 63: Rechenzeit beim Fliegen

Gemessen am 2026-12-04 mit `node scripts/bench.mjs` auf dem Mac mini: fester Flug der Strecke 1 mit 3 Bots (fester Zufall), ohne Grafik, in Node statt im Browser. Die Zeiten hängen vom Rechner ab und schwanken von Lauf zu Lauf.

## Vorher (Anker-Suche über alle Quader), 3 Läufe

| Teil | Median ms | 99 % ms | Maximum ms |
|---|---:|---:|---:|
| Physik | 0,02 | 0,20–0,23 | 3,9–6,0 |
| Anker-Wahl | 0,00 | 43,9–47,4 | 111–197 |
| Bots | 0,08–0,09 | 4,1–4,5 | 7,1–14,0 |
| zusammen | 0,12–0,14 | 44,1–47,6 | 113–198 |

Bilder über 8 ms: 199–208.

## Nachher (große Listen in 100-m-Kacheln, Masten vor dem `acos` aussortiert)

4488 Bilder, 142840 Gebaeude, 52358 Masten, 3 Bots

| Teil | Median ms | 99 % ms | Maximum ms |
|---|---:|---:|---:|
| Physik | 0,02 | 0,25 | 16,07 |
| Anker-Wahl | 0,00 | 3,57 | 93,21 |
| Bots | 0,09 | 4,56 | 13,26 |
| zusammen | 0,14 | 5,83 | 94,94 |

Bilder ueber 8 ms: 17
- Bild 0: Physik 2,08, Anker 7,01, Bots 0,89
- Bild 6: Physik 0,10, Anker 9,38, Bots 0,18
- Bild 312: Physik 0,87, Anker 93,21, Bots 0,86
- Bild 384: Physik 0,19, Anker 9,22, Bots 0,06
- Bild 464: Physik 0,04, Anker 0,00, Bots 13,26
- Bild 505: Physik 16,07, Anker 0,00, Bots 0,11
- Bild 510: Physik 0,03, Anker 8,71, Bots 0,04
- Bild 559: Physik 0,05, Anker 0,00, Bots 12,67
- Bild 564: Physik 0,04, Anker 5,80, Bots 11,76
- Bild 648: Physik 0,25, Anker 21,24, Bots 0,21
- Bild 702: Physik 0,04, Anker 18,93, Bots 0,26
- Bild 738: Physik 0,06, Anker 9,72, Bots 0,24
- Bild 1350: Physik 0,03, Anker 3,65, Bots 4,34
- Bild 2088: Physik 0,52, Anker 15,82, Bots 0,45
- Bild 2502: Physik 0,02, Anker 8,36, Bots 0,11
- Bild 2508: Physik 0,03, Anker 10,10, Bots 0,10
- Bild 4104: Physik 0,16, Anker 6,49, Bots 3,78

## Task 66 (2026-12-04): restliche Ausreißer

Ursachen, einzeln gemessen:
- Bild 312 (80–180 ms) ist der erste Schuss. Dabei wurde der Kachel-Index über alle Quader erst gebaut (112 ms von Bild 312): vom ESB-Dach aus kommt vorher kein Mast in Frage. Jetzt baut `prepareAnchors` ihn beim Start. Im Browser (Chrome ohne Fenster) braucht der erste Schuss ohne den Aufruf 148 ms, mit ihm 6 ms.
- Bild 648 (20–55 ms): Suche des angepeilten Masts über alle 52 000 Masten. Masten jetzt auch in Kacheln.

Nachher, 3 Läufe:

| Teil | Median ms | 99 % ms | Maximum ms |
|---|---:|---:|---:|
| Physik | 0,01–0,02 | 0,19–0,26 | 5,5–32,1 |
| Anker-Wahl | 0,00 | 0,44–0,48 | 2,9–10,1 |
| Bots | 0,08–0,09 | 1,14–1,32 | 12,7–51,8 |
| zusammen | 0,10–0,11 | 1,63–1,84 | 12,7–51,8 |

In 6 weiteren Läufen mit CPU-Zeit je Bild lag das Maximum bei 12,8–50,1 ms. Die Bilder über 16 ms liegen bis auf Bild 648 (16–17 ms) jedes Mal woanders. Die längsten (24 und 50 ms) hatten nur 0,2 und 0,6 ms CPU-Zeit: Der Prozess kam nicht dran (Last des Rechners 4,5–5,4). Bei anderen lag die CPU-Zeit über der Uhrzeit, es liefen also Nebenthreads mit (vermutlich Speicherbereinigung oder Übersetzer, nicht belegt). Beides hängt an Rechner und Laufzeit, nicht an einer bestimmten Stelle im Spielcode. Ob es im Browser auftritt, ist für Bots und Physik nicht gemessen.
