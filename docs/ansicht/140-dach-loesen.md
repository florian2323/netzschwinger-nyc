# 140: Bot löst auf dem Dach das Seil (Messoption `DACH=1`)

Regel (nur mit `DACH=1` in `scripts/bot-routes.mjs`, im Bot `roofRelease`, Standard aus): steht der Bot auf einem Dach (senkrechte Geschwindigkeit 0) und das Seil hängt noch, lässt er es los, genau wie ein Spieler mit Loslassen, und springt danach wie von jedem Dach ab. Gemessen: `TRACE=1 [TUNE=93] [DACH=1] node scripts/bot-routes.mjs 600 <Strecke>`, gleiche Zufallswerte wie in 137 bis 139.

| Strecke | Regel | Sitzung 1: Ziele | zuerst in Versuch | angekommen (von 601) | Bestzeit Sitzung 1 | Enden nach Ziel 2 in ≥ 35 m | davon „still auf Dach mit Seil“ |
|---|---|---|---|---|---|---|---|
| midtown, `TUNE=93` | aus | 2/4 | 169, 508 | 0 | – (Sitzung 2: 457 s, 1 von 85) | 129 | 97 |
| midtown, `TUNE=93` | an | **4/4** | 132, 331, 358, 380 | 123 | 1307,7 s | 197 | 1 |
| midtown, ohne `TUNE` | aus | 4/4 | 287, 407, 423, 441 | 100 | 428,3 s | 165 | 39 |
| midtown, ohne `TUNE` | an | 4/4 | 137, 265, 275, 284 | 205 | 481,8 s | 248 | 2 |
| kurz, ohne `TUNE` | aus | 2/2 | 81, 102 | 254 | 260,9 s | – | – |
| kurz, ohne `TUNE` | an | 2/2 | 25, 40 | 290 | 242,7 s | – | – |

(„still auf Dach mit Seil“: am Ende Seil dran, 3 s regungslos. Sitzung 2 schafft überall 4/4 bzw. 2/2 mit den gespeicherten Wegen.)

## Befund
- Die Regel behebt das Festhängen: 97 → 1 Enden „still auf Dach mit Seil“ unter `TUNE=93`, ohne `TUNE` 39 → 2.
- **Midtown unter `TUNE=93` schafft mit der Regel 4/4** in Sitzung 1 (vorher 2/4), 123 von 601 Versuchen kommen ans Ende (vorher 0). Die Bestzeit ist mit 1308 s sehr lang (ohne `TUNE` 428 s): die Wege unter 93 sind mit der Regel möglich, aber noch langsam; Einzelmessung, ein Startwertsatz.
- Auch ohne `TUNE` hilft die Regel (Ziele früher, doppelt so viele Ankünfte), Bestzeit dort aber schlechter (482 gegen 428 s, Einzelmessung); `kurz` unverändert 2/2, etwas früher.
- Bot-Standard und Spielstandard unverändert (Option aus); Test: `tests/bot.test.js`, „Seil auf dem Dach lösen“.
