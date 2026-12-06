# Task 123: Südspitze, wo die gescheiterten Startwerte hängen (2026-12-06)

Messung mit `node scripts/bot-island-seeds.mjs sued <Startwert>` (jetzt mit Auswertung): sechs Bots mit gemeinsamem Wissen,
ein Ziel (Südspitze, Mitte rund 5,5 km vom Start), höchstens 1500 Versuche, 7 Läufe gleichzeitig auf 4 Kernen (Sekunden daher
lang). Bot und Fixtures unverändert. „Rest“ = Abstand zur Zielmitte (Ziel gilt ab 150 m). Endart aus dem Zustand vor dem
Schritt geschlossen: Straße = im Sinkflug unter 30 m, still = 3 s unter 1 m/s, sonst = z. B. Landungen, Laufzeit.

| Startwert | Ergebnis | bester Rest (Ort, nach Versuch) | letzte 200 Enden | häufigste 200-m-Zelle (Ecke x,z) |
|---|---|---|---|---|
| 23 | erreicht (211) | 150 m (147, 5521), 210 | 91 Straße, 93 still, 15 sonst | -200,5200: 55 still |
| 4000 | erreicht (273) | 150 m (154, 5523), 272 | 142 Straße, 49 still, 8 sonst | 400,2000: 31 (17 still, 13 Straße) |
| 1000 | nicht | 3087 m (-30, 2587), 763 | 184 Straße, 16 still | -200,2200: 110 Straße |
| 5 | nicht | 1868 m (1358, 4266), 778 | 184 Straße, 16 still | 1000,3600: 101 Straße |
| 11 | nicht | 1185 m (921, 4792), 246 | 185 Straße, 15 still | 800,3200: 196 (181 Straße, 15 still) |
| 37 | nicht | 181 m (71, 5497), 1280 | 200 Straße | 0,5400: 200 Straße |
| 59 | nicht | 1912 m (402, 3778), 924 | 115 still, 85 Straße | 400,3400: 92 (47 still, 45 Straße) |

## Befund

- **Die fünf scheitern an fünf verschiedenen Stellen**, nicht an einer gemeinsamen Lücke: z = 2200 (1000), 3200 (11), 3400–3600
  (59, 5) und ganz am Ende bei z = 5400 (37). Es gibt also keinen einzelnen Aufsatz, der die Südspitze unerreichbar macht; die
  angekommenen Läufe fliegen dieselben Stellen (z. B. 4000 bei 400,2000) und kommen durch.
- **Die letzten 200 Versuche sterben meist an derselben Stelle auf dieselbe Art** (1000, 5, 11, 37: 50 bis 100 % in einer
  200-m-Zelle, fast alle auf der Straße). Das ist dasselbe Muster wie an der Nordspitze (`102-bot-nordspitze.md`): der Bot probiert
  weiter an einem Abschnitt herum, den er mit seinem bisherigen Wissen nicht schafft. Wo mehr „still“ vorkommt (59, 23), hängt er
  am Seil.
- **37 war fast da:** Rest 181 m (Ziel ab 150 m) nach 1280 Versuchen, danach 200 von 200 Versuchen auf der Straße in der Zelle
  (0, 5400) – 30 m fehlen, und diese Zelle ist die letzte vor dem Ziel. 11 steckt dagegen bei 1185 m Rest (x ≈ 800) und ist von
  seinem Besten (nach 246 Versuchen) seither nicht mehr weitergekommen: über 1250 Versuche ohne neuen Stand.
- Keine Läufe in einem Quader (`innen` 0).

## Folgerung (nicht gebaut)

Wie an der Nordspitze: Die Bots bleiben an einem Stand hängen. Ob die Südspitze Zwischenziele braucht (wie Nord: `via`) oder
der Bot bei langem Stillstand mehrere Stände zurückgehen soll (Variante A in Task 102), hängt an Florians offener Frage zu 102 und
ändert den Bot; das ist hier nicht entschieden. Zwischenziele nur für die Südspitze wären ohne Botänderung machbar, würden aber die
Strecke ändern und müssten im Spiel geprüft werden.
