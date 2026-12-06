# Task 131: Welche Gesichtsstellen man im Spiel sieht (2026-12-06)

Aufbau: Gesichtsblatt mit vier waagerechten Streifen (Strich 8 px auf 256 px, Breite 0,2 bis 0,8) bei 0,5 rot, 0,6 blau, 0,7 grün, 0,8 schwarz. Figur auf dem ESB-Dach, Kamera vor der Figur, Bildschirm 1000 x 700. Spielabstand (Kopf rund 25 px): `131-gesicht-vorn.png` (Kamera 5,7 m davor); dichter (Kopf rund 65 px): `131-gesicht-nah.png` (2,2 m).

| Streifen | Blatthöhe | im Nahbild | im Spielabstand |
|---|---|---|---|
| rot | 0,5 | ganz, klar | als dünne Linie sichtbar (rot 7,5 % der Kopfpunkte), nicht als Linie lesbar |
| blau | 0,6 | ganz, klar | 0,9 % der Kopfpunkte, kaum |
| grün | 0,7 | nur ein Splitter am Kinnrand (1,6 %), halb vom Rumpf verdeckt | 0 % |
| schwarz | 0,8 | 0 %, ganz verdeckt | 0 % |

Abstand der Streifen im Nahbild: 11 px je 0,1 Blatthöhe, der Kopf endet beim Rumpf etwa bei 0,69.

**Ergebnis:** Zeichnung ist von vorn bis rund **0,68** der Blatthöhe zu sehen, darunter nicht. Bei Spielabstand sind selbst die Streifen bei 0,5/0,6 nur Striche; dünne Linien (8 px) gehen dort unter, Augen von 44 px Durchmesser (Task 129) sind lesbar. Für Kinder heißt das: Mund und Kinn nicht unter 0,68 zeichnen, dicke Striche nehmen.

**Entscheidung (Grundsatz 7 und 9):** Die Mundhilfslinie bleibt bei 0,65 (so sitzt der Mund der eingebauten Gesichter, `drawFace`); neu zeigt das Blatt eine gestrichelte **Sichtgrenze** bei 0,68 mit „darunter verdeckt“ (`FACE_GUIDE.visibleY`, gemessen, nicht abgeleitet). Verworfen: die Mundlinie hochziehen (wäre nicht mehr dort, wo die eingebauten Mündchen sitzen) und das Blatt auf die sichtbare Höhe stauchen (ändert Lage aller Hilfslinien und Zeichnungen, mehr als verlangt).

Nebenbeobachtung (nicht gebaut): Die eingebauten Mundformen (Mitte bei 0,65, teils bis 0,7) liegen damit selbst am Rand des Sichtbaren.
