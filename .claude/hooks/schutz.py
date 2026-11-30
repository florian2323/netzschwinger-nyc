"""Schutz vor Versehen beim Schreiben von Dateien (keine Sicherheitsgrenze).

Blockiert Edit/Write auf .env-Dateien und alles unter .git/.
Exit-Code 2 = Claude Code bricht die Aktion ab und zeigt die Meldung.
"""
import json
import sys
from pathlib import Path

sys.stderr.reconfigure(encoding="utf-8")  # Windows-Konsole sonst cp1252
data = json.load(sys.stdin)
path = Path(data.get("tool_input", {}).get("file_path", ""))

if path.name == ".env" or path.name.startswith(".env.") or ".git" in path.parts:
    print(f"Blockiert: {path} ist geschützt.", file=sys.stderr)
    sys.exit(2)
