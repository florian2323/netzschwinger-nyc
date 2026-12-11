# Task 186: Leistung nach Figur und Dachaufbauten (2026-12-11)

`node scripts/perf.mjs`, mit dem heutigen Skript auf drei Ständen: **vorher** `e3e6686` (vor 163), **nach 184** `f5c8dc0`,
**heute** `4818dea`. Vierte Stelle neu im Skript: Flug über niedrigen Häusern, Kamera wie in `184-nachher-nah.png`
(Ort -247, 114, 198, Blick -247, 107, 183). Zwischen `e3e6686` und `f5c8dc0` liegen neben 163, 183, 184 auch die
Wahrzeichen- und Brücken-Tasks 165–180.

## Mit Details (Standard)
| Stelle | Aufrufe vorher | nach 184 | heute | Dreiecke vorher | nach 184 | heute | Dreiecke heute/vorher |
|---|---:|---:|---:|---:|---:|---:|---:|
| Start | 166 | 180 | 186 | 1.239.522 | 1.661.754 | 1.674.830 | +35 % |
| Midtown | 178 | 184 | 192 | 1.023.958 | 1.450.242 | 1.459.090 | +42 % |
| Brooklyn Bridge | 219 | 241 | 260 | 1.420.824 | 1.838.840 | 1.858.508 | +31 % |
| Flug über niedrigen Häusern | 167 | 173 | 178 | 1.034.336 | 1.458.928 | 1.468.248 | +42 % |

## Schlicht (`wahrzeichen=a&bruecke=a&bot=aus`)
| Stelle | Aufrufe vorher | nach 184 | heute | Dreiecke vorher | nach 184 | heute |
|---|---:|---:|---:|---:|---:|---:|
| Start | 136 | 138 | 142 | 1.237.406 | 1.648.562 | 1.660.142 |
| Midtown | 164 | 166 | 171 | 1.007.656 | 1.418.896 | 1.426.376 |
| Brooklyn Bridge | 175 | 177 | 181 | 1.401.928 | 1.813.432 | 1.822.948 |
| Flug über niedrigen Häusern | 159 | 161 | 166 | 1.030.774 | 1.441.702 | 1.449.342 |

## Renderzeit
Software-Grafik, 1,5 bis 7,5 ms, springt zwischen den Ständen ohne Richtung. Sie belegt nichts. **Die Bildrate auf
echter Grafikkarte ist weiterhin nicht gemessen.**

## Ursachen
Beide Grenzen sind überschritten (mehr als 20 % Dreiecke, mehr als 10 Zeichenaufrufe).

- **Dreiecke: die Dachaufbauten (184).** `rooftopItems` liefert 17.372 Quader (208.464 Dreiecke) und 1.873 Wassertanks
  (je 108, zusammen 202.284): 410.748, praktisch genau der Zuwachs in „schlicht“ (rund 411.000). Sie liegen in zwei
  `InstancedMesh` über die ganze Stadt, darum wird nie etwas außerhalb des Blicks weggelassen: jedes Bild zeichnet
  alle Dächer von Manhattan. → Task 235
- **Zeichenaufrufe: Wahrzeichen und Brücken.** Von heute minus vorher (+20 / +14 / +41 / +11) bleiben in „schlicht“
  nur +6 / +7 / +6 / +7. Der Rest, vor allem an der Brooklyn Bridge, kommt mit den Details (Tasks seit 165; welcher
  Aufsatz wie viel kostet, ist nicht gemessen). → Task 236
- **Figur (163, 183): klein.** Je Figur 11 → 15 Meshes und 1.424 → 2.180 Dreiecke (in Node gezählt). `perf.mjs` misst
  sie nicht mit: mit `bot=aus` kommen auf `e3e6686` und heute dieselben Zahlen wie mit Bots heraus. Geschätzt bei vier
  Figuren im Bild höchstens 16 Aufrufe mehr, mit Schattenwurf bis 32. Kein eigener Task.
