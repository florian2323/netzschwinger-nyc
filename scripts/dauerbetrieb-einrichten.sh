#!/usr/bin/env bash
# Richtet scripts/dauerbetrieb.sh als Dienst auf dem Mac ein (launchd, Benutzer-Agent):
# startet bei der Anmeldung und nach einem Neustart, startet nach einem Absturz neu, aber nicht nach STOP.
# Während er läuft, schläft der Mac nicht ein (caffeinate).
#
#   scripts/dauerbetrieb-einrichten.sh         einrichten und sofort starten
#   scripts/dauerbetrieb-einrichten.sh --weg   Dienst entfernen
set -eu
cd "$(dirname "$0")/.."
NAME=de.netzschwinger.dauerbetrieb
PLIST="$HOME/Library/LaunchAgents/$NAME.plist"
DOMAIN="gui/$(id -u)"

if [ "${1:-}" = --weg ]; then
  launchctl bootout "$DOMAIN/$NAME" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Dienst entfernt."
  exit 0
fi

for b in node npm git claude gh; do
  command -v "$b" >/dev/null || { echo "Fehlt: $b (siehe Anleitung)"; exit 1; }
done
# launchd kennt die PATH-Einstellungen der Shell nicht: Fundorte von node, claude und gh (Issues) mitgeben
P="$(dirname "$(command -v node)"):$(dirname "$(command -v claude)"):$(dirname "$(command -v gh)"):/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

mkdir -p "$HOME/Library/LaunchAgents"
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$NAME</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/caffeinate</string><string>-i</string>
    <string>$PWD/scripts/dauerbetrieb.sh</string>
  </array>
  <key>WorkingDirectory</key><string>$PWD</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$P</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>300</integer>
  <key>StandardOutPath</key><string>$PWD/dauerbetrieb.log</string>
  <key>StandardErrorPath</key><string>$PWD/dauerbetrieb.log</string>
</dict>
</plist>
EOF

launchctl bootout "$DOMAIN/$NAME" 2>/dev/null || true
launchctl bootstrap "$DOMAIN" "$PLIST"
echo "Dienst läuft. Log: $PWD/dauerbetrieb.log"
echo "Status: launchctl print $DOMAIN/$NAME | grep state"
