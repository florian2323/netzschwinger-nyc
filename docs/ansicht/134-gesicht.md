# Task 134: Ganzes Gesichtsblatt sichtbar (2026-12-07)

Neu: Das Zeichenblatt wird senkrecht auf 0 bis `VISIBLE` = 0,7 der Kopfhöhe gelegt (`placeFaceDrawing`, `src/world/face.js`), nicht mehr auf 0 bis 1; der Rest des Kopfes ist Haut. Die Hilfslinien (`FACE_GUIDE`) sind durch 0,7 geteilt: Augen auf 0,67, Nase 0,81, Mund 0,93 der Blatthöhe, dort wo `drawFace` sie auf den Kopf malt. Die Sichtgrenze-Linie aus 131 entfällt.

Aufnahme wie 131 (ESB-Dach, Kamera 2,2 m vor der Figur, 1000 x 700), Streifen bei 0,5 rot, 0,6 blau, 0,7 grün, 0,8 schwarz, 0,9 orange, 0,97 violett (Strich 8 px auf 256 px): `134-gesicht-nah.png`.

| Streifen | Blatthöhe | im Nahbild |
|---|---|---|
| rot | 0,5 | ganz |
| blau | 0,6 | ganz |
| grün | 0,7 | ganz (131: nur Splitter) |
| schwarz | 0,8 | ganz (131: verdeckt) |
| orange | 0,9 | ganz |
| violett | 0,97 | ganz, dicht über dem Rumpfrand |

**Ergebnis:** alle sechs Streifen sind sichtbar, das Blatt ist bis rund 0,97 nutzbar (vorher 0,68). Eingebautes Gesicht von vorn: `134-gesicht-eingebaut.png` (Augen, Brauen, Nase, Mund vollständig; der weiße Punkt in der Bildmitte ist das Fadenkreuz).
Mit 0,7 statt 0,68 liegt das Blattende knapp am Rumpfrand; die letzten Prozent können verdeckt sein, gemessen bis 0,97 sichtbar. Gespeicherte Zeichnungen rutschen mit (nach oben gestaucht), wie in der Aufgabe erlaubt. Gestaucht heißt: Kreise auf dem Blatt wirken auf dem Kopf etwas breiter als hoch (Verhältnis 1 : 0,7); das gleicht die Kugelwölbung zum Teil aus.
