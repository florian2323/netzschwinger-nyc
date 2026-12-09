# Task 188: Hauskante und Lücke (`?kissen=b`)

Messung mit `node scripts/luecke-messen.mjs b 30000` (Wiederholen: gleiches Ergebnis, fester Zufallsstart).
5471 Flüge mit 20 m/s auf Höhe 25 m, 0 bis 18° zur Wand hin, 0,6 / 1,5 / 3 m Abstand, an echten Fassaden aus
`data/nyc/buildings.json`, 3 s ohne Schwerkraft und Seil. „In Lücke“ heißt: Der Flug biegt unterwegs über 25° ab und
steht dabei an einer Stelle, die quer nur weniger als 6 m frei ist.

| Fassung | in Lücke | davon durch Ecken- oder Stufenregel | Flüge, die stehen bleiben | Flüge unter 90 % Tempo |
| --- | --- | --- | --- | --- |
| `?kissen=b` heute | 113 (2,1 %) | 86 (`cornerPass` 28, `stepPass` 76) | 3193 | 3878 |
| ohne `?kissen=b` | 116 | – | 647 | 4027 |
| Versuch: Kante nur umfliegen, wenn daneben mindestens 5 m frei sind | 84 | 57 | 3383 | 4113 |

Der Versuch (Diff nicht übernommen, wieder zurückgenommen) behob 50 Flüge und machte 21 neue schlecht. Meist blieb
der Flug stattdessen stehen (Tempo 0), nur an wenigen Stellen ging es auf der Straßenseite mit vollem Tempo weiter
(`nyc1078033-16`, `nyc1080027-4`, `nyc1081287-7`). Drei saubere Stellen für den geforderten Test
(„höchstens 10° von der Straße weg, mindestens 90 % Tempo“) ergab das nicht; die Stichprobe liegt zudem zu oft an
Treppenfassaden (viele Teile je Haus), nicht an der einen kleinen Kante von Florian.

**Schluss:** Drei von vier Entgleisungen kommen aus den beiden Sonderregeln (Ecke, Stufe), nicht aus dem Polster selbst.
Eine dritte Regel („Platz daneben“) ließ mehr Flüge stehen bleiben (+190) und löste nur ein Viertel der Fälle. Das ist
der Punkt aus der Kontrolle: nicht noch eine Sonderregel stapeln, sondern Florian fragen, ob der Mechanismus stimmt.
Kein Code geändert, Standard unverändert.
