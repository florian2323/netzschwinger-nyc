# Task 199: Mess-Skript fliegt den Standard (2026-12-10)

`node scripts/bot-routes.mjs 200 kurz`, Startwertsatz 0.

## Vorher (altes Skript, ohne `TUNE`)
```
kurz, Sitzung 1 (2 Abschnitte): 2/2 Ziele, zuerst in Versuch 25, 40 von 200, angekommen 49 von 201 Versuchen, beste Zeit 242.7 s
kurz, Sitzung 2 (2 Abschnitte): 2/2 Ziele, zuerst in Versuch 6, 6 von 200, angekommen 6 von 12 Versuchen, beste Zeit 245.7 s
```

## Nachher, `TUNE=alt` (gleiche Schlusszeilen)
```
Steuerung: alt (TUNE=alt)
Zwischenstand kurz, Sitzung 1: Versuch 100, 2/2 Ziele, zuerst in Versuch 25, 40, angekommen 1
Zwischenstand kurz, Sitzung 1: Versuch 200, 2/2 Ziele, zuerst in Versuch 25, 40, angekommen 49
kurz, Sitzung 1 (2 Abschnitte): 2/2 Ziele, zuerst in Versuch 25, 40 von 200, angekommen 49 von 201 Versuchen, beste Zeit 242.7 s
kurz, Sitzung 2 (2 Abschnitte): 2/2 Ziele, zuerst in Versuch 6, 6 von 200, angekommen 6 von 12 Versuchen, beste Zeit 245.7 s
```

## Nachher, ohne `TUNE` (Standard des Spiels)
```
Steuerung: Standard des Spiels
Zwischenstand kurz, Sitzung 1: Versuch 100, 2/2 Ziele, zuerst in Versuch 82, 87, angekommen 4
Zwischenstand kurz, Sitzung 1: Versuch 200, 2/2 Ziele, zuerst in Versuch 82, 87, angekommen 48
kurz, Sitzung 1 (2 Abschnitte): 2/2 Ziele, zuerst in Versuch 82, 87 von 200, angekommen 48 von 201 Versuchen, beste Zeit 146.5 s
kurz, Sitzung 2 (2 Abschnitte): 2/2 Ziele, zuerst in Versuch 6, 6 von 200, angekommen 6 von 12 Versuchen, beste Zeit 146.5 s
```

Rechenzeit auf dem Mac mini: Standard 126 s, alte Steuerung 70 s (je ein Lauf, Last nicht kontrolliert).
