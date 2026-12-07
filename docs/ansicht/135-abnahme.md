# Task 135: Abnahme Ziel 4 nach 134 (2026-12-07)

Zwei Testzeichnungen per `window.netzschwinger.avatar(...)`, Aufnahme auf dem ESB-Dach, 1000 x 700, `play()` und `freeze` (Kamera 4 m vor der Figur, Blick auf die Figur), „0 fps“ wegen fehlender Grafikkarte. Anzug beide Male vier Querstreifen (wie 132).
- **Neu** (`135-spiel-vorn.png`): wie ein Kind über das ganze Blatt malt: zwei große schwarze Augen (44 px) mit Glanzpunkt auf der Augen-Hilfslinie (0,67), roter Lachmund (Bogen, Radius 51 px, Strich 18 px), tiefster Punkt auf der Mund-Hilfslinie (0,93).
- **Alt** (`135-spiel-vorn-alt.png`, Gegenprobe): Mund wie in 132 (Mitte 0,51, Radius 0,14, tiefster Punkt 0,65). Die Augenhöhe der 132-Zeichnung ist nicht festgehalten; hier geraten: 0,40, Augen 44 px. Die Gegenprobe ist deshalb nur beim Mund vergleichbar.

Messung: `node scripts/zeichnung-messen.mjs <bild> 450 184 552 402 215` (Rechteck von Hand um die Figur, Kopf bis y = 215; der Kopf ist nur rund 30 px groß, die Zahlen sind grob).

| Bild | Kopf: rot / dunkel | Erkennbar ohne Vergrößerung |
|---|---|---|
| `135-spiel-vorn.png` | rot 1,3 %, dunkel 1,4 % | **Augen: ja**, zwei kräftige dunkle Punkte. **Mund: ja**, breiter roter Bogen unter den Augen, als Lachen lesbar. Streifen: ja. |
| `135-spiel-vorn-alt.png` | rot 1,5 %, dunkel 0,5 % | Augen: ja, kleiner und blasser (hier höher gemalt). Mund: ja, klein, als Lächeln lesbar, schmaler als neu. |

## Ergebnis
- Das Rotanteil-Maß taugt hier nicht, den Mund zu vergleichen: der Kopf ist 30 px groß, die Zahl 3,3 % aus 132 stammt aus einem anderen Rechteck und ist nicht vergleichbar (gleiches Rechteck: neu 1,3 %, alt 1,5 %; Hautfarbe und Hintergrund zählen mit). Maßgeblich ist der Augenschein.
- Der Mund wirkt jetzt breiter und ist ohne Vergrößerung als Lachmund zu lesen; unten am Kinn wird nichts mehr abgeschnitten (tiefster Punkt 0,93 voll sichtbar). Größer als in 132, aber der Kopf bleibt im Spielabstand klein; das liegt an der Figurgröße, nicht an der Zeichnung.
- Nichts bleibt unlesbar, kein 🎨-Task nötig. Rat an Kinder jetzt: das ganze Blatt benutzen, dicke Striche (18 px); „nicht unter 0,68“ gilt nicht mehr.
