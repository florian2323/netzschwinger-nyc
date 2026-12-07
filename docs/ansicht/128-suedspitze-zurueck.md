# Task 128: Südspitze, hilft Zurückgehen bei Stillstand? (2026-12-07)

Messung mit `node scripts/bot-island-seeds.mjs sued <Startwert>`, einmal so und einmal mit `VARIANTE=A`: sechs Bots mit gemeinsamem
Wissen, höchstens 1500 Versuche, 4 Läufe gleichzeitig auf 4 Kernen. `src/game/bot.js` ist unverändert; Variante A setzt das Skript
nur beim Laden ein.

**Variante A** (nach der Beschreibung in `102-bot-nordspitze.md` neu gebaut, die Wegwerf-Kopie von damals gibt es nicht mehr):
Alle Bots zählen gemeinsam. Nach 100 Versuchen ohne neuen besten Zwischenstand 1, 2, … 8 Stände zurück, dann wieder 1. Ein neuer
bester Stand setzt Zähler und Stufe zurück. Sie ersetzt die bisherige Sackgassen-Regel (ein Bot, 100 Versuche, ein Stand).

| Startwert | ohne: erreicht | Versuche | bester Rest | mit A: erreicht | Versuche | bester Rest |
|---|---|---|---|---|---|---|
| 0 | ja | 1380 | 150 m | ja | 535 | 150 m |
| 1000 | nein | 1501 | 3087 m | ja | 379 | 150 m |
| 2000 | ja | 860 | 150 m | ja | 541 | 150 m |
| 4000 | ja | 273 | 150 m | ja | 273 | 150 m |
| 5 | nein | 1501 | 1868 m | ja | 1231 | 150 m |
| 11 | nein | 1501 | 1185 m | ja | 251 | 150 m |
| 23 | ja | 211 | 150 m | ja | 211 | 150 m |
| 37 | nein | 1501 | 181 m | ja | 457 | 150 m |
| 59 | nein | 1501 | 1912 m | ja | 767 | 150 m |
| 71 | ja | 1133 | 150 m | ja | 1289 | 150 m |
| 83 | ja | 853 | 150 m | ja | 523 | 150 m |
| 97 | ja | 412 | 150 m | ja | 412 | 150 m |

(Rest = Abstand zur Zielmitte, das Ziel gilt ab 150 m.) Ohne A: 7 von 12, Median der angekommenen 853 Versuche; die Zahlen
gleichen Task 121. Mit A: 12 von 12, Median 490 Versuche. Nie in einem Quader (`innen` 0).

**Folgerung:** Variante A hilft an der Südspitze deutlich (12 statt 7 von 12, nur Startwert 71 braucht mehr Versuche).

Nicht gemessen: die Wirkung von A auf die drei Zeitrennen-Strecken (nur lange Abschnitte über 2 km haben Zwischenstände) und auf
gespeichertes Wissen.
