# Task 132: Abnahme Ziel 4 nach 130 und 131 (2026-12-07)

Testzeichnung wie in 129 (`129-abnahme.md`), nur der Mund neu auf die Hilfslinie: **Gesicht** zwei große schwarze Augen (Durchmesser 44 px auf 256 px) mit weißem Glanzpunkt, roter Lachmund, Strich 18 px, Bogen mit Mitte bei 0,51 und Radius 0,14 der Blatthöhe, tiefster Punkt 0,65 (Mundlinie), mit Strich bis rund 0,69, also an der Sichtgrenze 0,68 (ein erster Versuch mit tiefstem Punkt 0,74 wurde verworfen, weil er unter der Sichtgrenze lag; das Bild ist die zweite Aufnahme); **Anzug** vier Querstreifen (rot, gelb, grün, blau) in der linken Blatthälfte (vorn), gelbes X (Strich 18 px) rechts (hinten). Aufnahme auf dem ESB-Dach, 1000 x 700, mit `netzschwinger.freeze` (feste Kamera 6 m hinter bzw. 4 m vor der Figur). Die Figur ist rund 150 px hoch, Kopf rund 40 px; „0 fps“, weil die Prüfung ohne Grafikkarte läuft.

Messung: `node scripts/zeichnung-messen.mjs <bild> x0 y0 x1 y1 kopf-bis-y` (Rechteck von Hand um die Figur, wie in 129).

| Bild | Gemessen (Anteil im Rechteck) | Erkennbar ohne Vergrößerung |
|---|---|---|
| `132-spiel-stand.png` (von hinten) | dunkel **0,1 %** (vorher 22,2 %), gelb 7,7 %, blau 13,8 % | **Zeichen hinten: ja**, gelbes X auf dem Rücken, dazwischen die blaue Anzugfarbe statt Schwarz. Streifen, Gesicht: nein (liegen vorn, erwartet). |
| `132-spiel-vorn.png` (Kamera vor der Figur) | dunkel **0,3 %**, rot 4,3 %, gelb 4,7 %, grün 5,9 %, blau 17,2 % (blau = Anzugfarbe zwischen den Streifen); Kopf: dunkel 0,8 %, rot 3,3 % | **Streifen: ja**, alle vier Farben auf Rumpf und Armen, Anzug zwischen den Streifen blau. **Augen: ja**, zwei dunkle Punkte. **Mund: ja, klein**: roter Bogen unter den Augen, als Lächeln lesbar, aber nur wenige Bildpunkte breit (Augenschein; Kopfrot 3,3 % enthält auch Hintergrund und Gesichtsfarbe, mit tiefer liegendem Mund (erster Versuch) 2,6 %). |
| `132-spiel-schwung.png` | dunkel 0,1 % | **Kein echter Schwung:** `freeze` hält das Spiel an, die Figur steht wie im Stand (Seil nicht sichtbar). Das Bild zeigt nur den Stand von hinten mit leichtem Abstand; zur Schwunglesbarkeit sagt es nichts Neues über 129 hinaus. |

## Ergebnis
- **Task 130 nachgeprüft:** freie Anzugstellen zeigen die Anzugfarbe, dunkel 22 % → 0,1 bis 0,3 %.
- **Task 131:** Mund auf 0,65 ist zu sehen, aber klein; Augen und Streifen sind klar. Das deckt sich mit 131 (dünne Linien gehen im Spielabstand unter). Keine neue Lücke, die ein Task braucht; Kindern bleibt der Rat: Mund nicht unter 0,68, dicke Striche.
- **Offen (Messverfahren, kein Spielfehler):** Eine Schwungaufnahme mit laufendem Spiel gelingt mit `freeze` nicht; 129 hat sie ohne dokumentierten Aufruf gemacht. Wer sie braucht, braucht ein Skript dafür (kein Task geschnitten).
