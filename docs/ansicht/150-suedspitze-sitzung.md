# Task 150: Südspitze, macht eine neue Sitzung weiter? (2026-12-09)

Befehl (je Startwert ein Aufruf, drei parallel): `node scripts/bot-island-session.mjs sued <Startwert>`
Sechs Bots mit gemeinsamem Wissen wie `flyBots`, aber mit `loadPool(storage, 'sued')`/`savePool` (Strecken-Wissen, Abschnitte) in einem
Attrappen-Speicher. Sitzung 1 mit Startwert, Sitzung 2 mit Startwert + 1000 (frische Bots, Wissen aus dem Speicher). Höchstens 1500 Versuche.
`src/game/bot.js` unverändert.

| Startwert | Sitzung 1 | Abschnitte danach | Sitzung 2 | Abschnitte danach | im ersten Flug |
|---|---|---|---|---|---|
| 4000 | nicht (1501) | 7 | nicht (1501) | 8 | nein |
| 23 | nicht (1501) | 10 | nicht (1501) | 9 | nein |
| 97 | nicht (1501) | 11 | erreicht, Versuch 156 | 18 | nein |

**Ergebnis:** Im ersten Flug kommt keine Sitzung 2 an (0 von 3). Eine von drei kommt in Sitzung 2 nach 156 Versuchen an, nachdem
Sitzung 1 es nicht geschafft hat: das gespeicherte Wissen hilft also, reicht aber nicht von selbst.

**Auffällig (belegt):** Mit Strecken-Wissen erreichte Sitzung 1 das Ziel in keinem der drei Startwerte, die im Test ohne Strecken-Wissen
(Task 121: `pool = { bests: [] }`) nach 211 bis 412 Versuchen ankommen. Bei Startwert 23 sank die Zahl der Abschnitte in Sitzung 2 von 10 auf 9
(ein geladener Abschnitt führte nicht mehr ans Ziel und wurde verworfen).

**Ursache: offen.** Vermutung (geraten): Das abschnittsweise Lernen (Task 97) ist für Strecken mit mehreren Zielen gebaut; bei einem
einzigen, sehr fernen Ziel verhält es sich anders als der Test. Nicht untersucht. Mögliche nächste Messung: gleiche Startwerte mit
Zwischenzielen (`stopsOf` mit `via`) oder mit Variante A aus Task 128 (Task 151).
Zu beachten: Die Südspitze im Test ist laut Florian (#14) vorerst ungeprüft.
