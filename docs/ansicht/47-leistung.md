# Leistung nach dem Ausbau (Task 47, 2026-12-02)

Gemessen mit `node scripts/perf.mjs`: ein Bild an drei festen Stellen, einmal mit allen Details, einmal schlicht
(`?wahrzeichen=a&bruecke=a&bot=aus`). Zeichenaufrufe und Dreiecke sind auf jedem Rechner gleich; die Renderzeit kommt aus
Chrome ohne Fenster (Software-Grafik) und taugt nur zum Vergleich untereinander.

| Stelle | schlicht | Details, vorher | Details, nach dem Zusammenfassen |
|---|---:|---:|---:|
| Start | 133 Aufrufe | 158 (+19 %) | 141 (+6 %) |
| Midtown | 160 Aufrufe | 220 (+37 %) | 166 (+4 %) |
| Brooklyn Bridge | 167 Aufrufe | 242 (+45 %) | 180 (+8 %) |

Dreiecke: überall etwa 1,2 bis 1,6 Millionen, die Details fügen rund 1 % hinzu.

Ursache des Zuwachses: Geländerstücke, Kronenbögen und Teile der Statue waren je ein eigenes Mesh. `src/world/merge.js`
fasst statische Teile mit gleichem Material zu einem Mesh zusammen.
