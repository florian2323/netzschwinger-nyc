# Directive: Problem einordnen und weiterarbeiten

Gilt, wenn: ein Lauf etwas nicht lösen darf oder kann und es in `PROBLEME.md` landet, oder Florian dort eine Entscheidung getroffen hat.

## Eintrag in `PROBLEME.md`
```
## <Datum> – Task <Nr>, <Kurztitel>
- **Art:** Infra | Regel | Daten | Geschmack
- **Status:** offen | entschieden | erledigt
- **Was nicht passt:** …
- **Gefunden:** … (mit Beleg: Befehl, Ausgabe, Datei)
- **Varianten:** 2–3 bei Art Daten oder Geschmack; bei Regel die gewählte mit Grund
- **Entscheidung:** offen | <Florians Wahl, Datum>
```

## Arten
| Art | Beispiel | Wer löst |
|---|---|---|
| Infra | Server antwortet nicht, Netz weg | Lauf selbst: andere Quelle suchen (z. B. offizielle Open-Data-Portale statt Freiwilligen-Server), in der Wartezeit unabhängige Tasks; erst nach 3 Fehlversuchen an Florian |
| Regel | Umrechnungsregel oder Prüfung passt nicht zum Fall | Lauf entscheidet technisch, begründet im Eintrag; Florian liest mit |
| Daten | Rohdaten widersprüchlich oder unplausibel | Lauf untersucht und belegt, Florian entscheidet |
| Geschmack | Aussehen, Spielgefühl, Namen | Florian |

## Nach dem Eintrag
1. Den Task in `TASKS.md` als blockiert markieren: `- [ ] **16. …** ⛔ PROBLEME.md <Datum>`.
2. Mit dem nächsten offenen Task weitermachen, der nicht vom blockierten abhängt. Keiner da: aufhören.

## Nach Florians Entscheidung
1. Entscheidung umsetzen, `npm run check`.
2. Die Regel dahinter als Learning in die passende Directive, damit derselbe Fall nicht wieder hier landet.
3. Status auf `erledigt`, Blockade im Task entfernen. Erledigte Einträge bleiben stehen, bis Florian aufräumt.

## Learnings
- Technische Fragen (Größen, Regeln, Prüfgrenzen) entscheidet der Lauf selbst; Florian will nur Geschmacksfragen vorgelegt bekommen (2026-11-30).
- Langsame oder hakende Quelle: nicht warten, sondern nach einer anderen Quelle suchen und die Wartezeit für unabhängige Arbeit nutzen. Beispiel: Overpass ausgelastet, NYC Open Data liefert alles in 14 s (2026-11-30, siehe `directives/osm-kachel.md`).
