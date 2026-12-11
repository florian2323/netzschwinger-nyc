<!-- Entwurf (Task 233, überarbeitet in Task 238). Beim Übernehmen nach README.md: Pfade „ansicht/…“ und „bots-uebergabe.md“ bekommen „docs/“ davor. -->

# Netzschwinger NYC

![Blick vom Empire State Building über Midtown nach Norden](ansicht/233-titel.png)

**Spring vom Empire State Building und schwing dich durch ganz Manhattan.** Faden ans nächste Hochhaus, Schwung holen, loslassen: Du rauschst durch Straßenschluchten, über Flüsse und unter der Brooklyn Bridge hindurch. Direkt im Browser, ohne Installation.

**Jetzt losschwingen:** https://florian2323.github.io/netzschwinger-nyc/ (am Rechner: zum Schwingen braucht es Maus und Tastatur)

## Steuerung

| Taste | Wirkung |
|---|---|
| Klick ins Bild | Maus fangen, umsehen |
| Linksklick | Faden schießen (der leuchtende Mast wird getroffen) |
| Rechtsklick, E oder Ctrl+Klick | Faden lösen, mit Schwung weiterfliegen |
| WASD | laufen; in der Luft und am Faden seitlich ausweichen |
| Leertaste | auf dem Dach springen, am Faden einholen |
| V | eigene Figur von hinten sehen |
| T | Zeitrennen an und aus; nach dem Ziel: noch einmal |
| B | den lernenden Bots zuschauen |
| M | Ton aus/an |
| F9 | die letzten 20 Sekunden Flug als Datei speichern |
| Esc | Pause |

## Was dich erwartet

- **Frei schwingen:** Hol dir die Ringe auf berühmten Dächern und flieg mitten durch die anderen, neben dem Chrysler Building oder unter der Brooklyn Bridge. Ein Pfeil am Bildrand führt dich zum nächsten.
- **Zeitrennen:** Jag deiner eigenen Bestzeit hinterher: Sie fliegt beim nächsten Versuch als durchscheinende Figur mit. Vier Strecken (Midtown kurz, Midtown, Downtown lang, Brücken).
- **Sightseeing:** Lass die Uhr weg und genieß die Aussicht, auf einer Tour vom Chrysler Building bis zur Brooklyn Bridge.
- **Deine Figur:** Zeichne Gesicht, Anzug und Hinterkopf selbst und flieg als deine eigene Erfindung durch die Stadt. Deine Zeichnungen kannst du sammeln; wer es eilig hat, wählt fertige Gesichter, Farben und Muster.
- **Tempo zum Hören:** Je schneller du wirst, desto lauter pfeift der Wind. Am Ziel läutet eine Glocke, dazu läuft leise Musik.
- **Ein Geheimnis:** Schaff eine Rennstrecke und sieh dich dann in der Nähe des Starts um. Dahinter wartet eine Comic-Welt (danach auch mit der Taste K).

## Die Stadt

Rund 45 000 echte Gebäude von der Südspitze bis Inwood, mit ihren Grundrissen und Höhen. Dächer, Straßen und Parks stammen aus Luftbildern, dazu kommen Hudson und East River, die Freiheitsstatue im Hafen und fünf Brücken von der Brooklyn Bridge bis zur George Washington Bridge.

Und diese Stadt ist zum Schwingen gebaut: Häng dich an Wassertürme, schwing von Baukran zu Baukran oder lass dich von Heißluftballons quer über den Central Park tragen.

## Wie es entstand

Ein Lernprojekt, an dem ich ausprobiere, wie man mit einem KI-Agenten (Claude Code) Schritt für Schritt etwas Größeres baut:

- **Directives** (`directives/`) beschreiben, was zu tun ist und wie: ein Task-Lauf, ein Kontroll-Lauf, wie Probleme eingeordnet werden.
- **Skripte** (`scripts/`) erledigen alles Deterministische: Daten holen und umrechnen, Gebäude prüfen, den Browser ohne Fenster testen.
- **Agenten-Läufe** arbeiten eine Taskliste ab, im Dauerbetrieb einer nach dem anderen. Ein Kontroll-Lauf prüft die Arbeit, bevor sie auf GitHub landet. Geschmacksfragen entscheidet der Agent nach festgelegten Grundsätzen.
- Gefühlte Fehler („fühlt sich an wie auf dem Mond“) werden mit einem Bot gemessen, der tausende Schwünge durch die echte Stadt fliegt. Bessere Bots werden ein eigenes Projekt ([Übergabe](bots-uebergabe.md)).

### GitHub-Issues statt Chat

Der übliche Weg ist: Claude Code öffnen und chatten. Dann geht es nur weiter, solange man davorsitzt. Hier laufen Fragen und Rückmeldungen über [GitHub-Issues](https://github.com/florian2323/netzschwinger-nyc/issues?q=is%3Aissue), und das hat die Arbeit viel unabhängiger von mir gemacht.

- **Der Agent fragt mich** (Markierung `florian`): mit Hintergrund, Optionen, Vor- und Nachteilen und einem Vorschlag. Ich hake ein Kästchen an, wann es mir passt. Bis dahin arbeiten die Läufe an anderem weiter.
- **Ich melde, was mir auffällt** (Markierung `feedback`): ein paar Worte genügen. Die Läufe sehen von selbst nach, ob etwas da ist, machen daraus einen Task und schreiben ins Issue, was daraus wurde. Ist etwas unklar, fragen sie dort nach.

Ein Beispiel ([#27](https://github.com/florian2323/netzschwinger-nyc/issues/27)): Ich schrieb „man kann das mit macbook nicht spielen. weil man nicht loslassen kann ohne rechtsklick.“ Ein Lauf machte daraus einen Task, ein weiterer baute die Taste E und Ctrl+Klick ein und meldete im Issue zurück, auch dass es am MacBook selbst noch nicht ausprobiert war. 23 Minuten nach meiner Meldung war das eingebaut, ohne dass ich einen Chat geöffnet hätte.

Das Repository ist öffentlich, als Auftrag zählt für den Agenten aber nur, was von mir kommt.

Kennzahlen zum Agenten-System (Tokens, Kosten, Autonomie): `public/dashboard/`.

## Selbst starten

```
npm install
npm run dev
```

Technik: Three.js, Vite, Vitest.

## Daten

Gebäude: [NYC Open Data, Building Footprints](https://data.cityofnewyork.us/Housing-Development/Building-Footprints/5zhs-2jue) (Stadt New York), umgerechnet von `scripts/nyc-convert.mjs`.

Dächer und Boden: Luftbild von [NYS ITS Geospatial Services](https://gis.ny.gov/orthoimagery) (Orthoimagery, Aufnahmen 2022–2025), geholt von `scripts/ortho-fetch.mjs`.

Empire State Building und Brücken: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende, verfügbar unter der [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). Rohdaten in `data/osm/raw/` und `data/bridges/raw.json`, umgerechnet von `scripts/osm-convert.mjs` und `scripts/bridges-convert.mjs`.
