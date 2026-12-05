# Task 69: Inselenden vermessen

Gemessen am 2026-12-05 mit `node scripts/island-ends.mjs` (Stand 095806d, fester Zufall). Lage in Spielmetern: -z = Norden (Avenues), +x = Osten.

Start (1, -1), Höhe 443 m. 3 Bots, 100 Versuche je Bot und Ende, erreicht: 150 m waagerecht.

| Ende | Ziel (x, z) | Luftlinie m | erreicht | beste Zeit s | Versuche | nächster Abstand m | Median m |
|---|---|---:|---|---:|---:|---:|---:|
| Süd (Battery) | (125, 5670) | 5673 | nein | – | 300 | 4434 | 5330 |
| Nord (Inwood) | (-2549, -14931) | 15146 | nein | – | 300 | 14193 | 14951 |
| Ost (East River, 42. Straße) | (1287, -747) | 1487 | nein | – | 300 | 695 | 1294 |
| West (Hudson, 42. Straße) | (-1962, -700) | 2083 | nein | – | 300 | 815 | 1863 |

## Wo die Versuche enden

- **Süd (Battery):** unten (Straße, Park, Wasser) 193, auf Dächern 85, hängt oder prallt in der Höhe 22. Häufigste Endstelle um (0, 200) mit 64 Versuchen; der Versuch, der dem Ziel am nächsten kam, endet bei (260, 1238), Höhe 0 m. Größte Strecke der Luftlinie ohne Mast im Umkreis von 100 m: 125 m (ab 5550 m vom Start).
- **Nord (Inwood):** unten (Straße, Park, Wasser) 164, auf Dächern 119, hängt oder prallt in der Höhe 17. Häufigste Endstelle um (0, -200) mit 77 Versuchen; der Versuch, der dem Ziel am nächsten kam, endet bei (280, -1018), Höhe 0 m. Größte Strecke der Luftlinie ohne Mast im Umkreis von 100 m: 1925 m (ab 2200 m vom Start).
- **Ost (East River, 42. Straße):** unten (Straße, Park, Wasser) 189, auf Dächern 97, hängt oder prallt in der Höhe 14. Häufigste Endstelle um (0, -200) mit 98 Versuchen; der Versuch, der dem Ziel am nächsten kam, endet bei (627, -530), Höhe 0 m. Größte Strecke der Luftlinie ohne Mast im Umkreis von 100 m: 0 m.
- **West (Hudson, 42. Straße):** unten (Straße, Park, Wasser) 172, auf Dächern 101, hängt oder prallt in der Höhe 27. Häufigste Endstelle um (-200, 0) mit 137 Versuchen; der Versuch, der dem Ziel am nächsten kam, endet bei (-1339, -175), Höhe 0 m. Größte Strecke der Luftlinie ohne Mast im Umkreis von 100 m: 75 m (ab 1575 m vom Start).

## Was das zeigt, und was nicht

- Kein Ende wird erreicht. Die meisten Versuche enden unten; die häufigste Endstelle liegt jeweils nur rund 200 m vom Start.
- Die Bots lernen nicht auf das Ziel hin: Ihre Bewertung (`src/game/bot.js`) zählt die Entfernung vom Start in beliebiger Richtung und neu besuchte Zellen, nicht die Annäherung.
- Ob ein Spieler die Enden erreichen kann, ist damit **nicht** beantwortet: Der Bot ist dafür zu schwach (Learning in `directives/code.md`). Das klären die Tasks 75 bis 78 mit einer Strahlsuche.
- Norden: Die Luftlinie hat eine lange Strecke ohne Masten (Lage passt zum Central Park, nicht eigens geprüft). Ob ein Weg außen herum trägt, ist nicht gemessen.

## Nachtrag: Strahlsuche

- **Ost (Task 75, 2026-12-05):** erreichbar. Feste Eingaben (`tests/fixtures/island-ost.json`) fliegen vom ESB in 21,6 s ohne Neustart bis 150 m an den Zielpunkt (`tests/island-route.test.js`). Der Fehlschlag oben lag also am Bot, nicht an der Welt. Wie schwer der Flug für einen Menschen ist, ist nicht gemessen.
- **Nord (Task 80, 2026-12-05):** Mit der neuen Abprallregel brach die Folge beim Zwischenziel (-750, -2950); ab dort neu gesucht, jetzt 461,1 s ohne Neustart.
- **West (Task 76, 2026-12-05):** erreichbar. Feste Eingaben (`tests/fixtures/island-west.json`) fliegen vom ESB in 30,0 s ohne Neustart bis 150 m an den Zielpunkt (Suche rund 7 min, Standardbreite). Auch hier lag es am Bot, nicht an der Welt. Wie schwer der Flug für einen Menschen ist, ist nicht gemessen.
- **Süd (Task 77, 2026-12-05):** erreichbar. Feste Eingaben (`tests/fixtures/island-sued.json`) fliegen vom ESB in 78,7 s ohne Neustart bis 150 m an den Zielpunkt (Suche rund 30 min, Standardbreite, in einem Stück). Die Mastlücke von 125 m kurz vor dem Ziel hat nicht verhindert, dass es einen Weg gibt. Wie schwer der Flug für einen Menschen ist, ist nicht gemessen.
- **Nord (Task 78, 2026-12-05):** noch nicht erreicht. Mit Zwischenzielen westlich um den Park fliegen feste Eingaben (`tests/fixtures/island-nord.json`) in 439,8 s ohne Neustart bis zum letzten Zwischenziel (-1800, -14750), 921 m vor dem Zielpunkt (`tests/island-route.test.js`). Den Rest hat die Strahlsuche nicht gefunden (Standardbreite, 600 Eingaben; kam nicht westlich von x ≈ -1865). **Ursache:** Westlich von x = -1850 (z von -15200 bis -14600) stehen nur 23 Gebäude, höchstens 9,8 m hoch, und in den 100-m-Rasterzellen von x -2700 bis -1800 kein Mast: Dort ist nichts, woran das Seil hoch genug hält. Abhilfe: Task 79. Die Suche ist kein Beweis, dass es keinen Weg gibt.
- **Nord (Task 79, 2026-12-05):** erreichbar. 14 freie Masten (`parkPoles` in `src/world/poles.js`, alte Welt `?inwood=a`) schließen die Lücke; die 27 gespeicherten Abschnitte gelten unverändert, der letzte kam in 50 Eingaben dazu. Feste Eingaben fliegen vom ESB in 459,8 s ohne Neustart bis 150 m an den Zielpunkt. Wie schwer der Flug für einen Menschen ist, ist nicht gemessen.
- **Süd (Task 99, 2026-12-05):** Bots erreichen das Ende; die festen Eingaben sind entfernt (`docs/ansicht/99-bot-inselenden.md`).
