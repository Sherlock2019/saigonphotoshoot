#!/usr/bin/env bash
# ./start.sh        start the site and print its addresses
# ./start.sh stop   stop it
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-4400}"; PIDF=.server.pid; LOG=server.log; URL="http://localhost:$PORT"
running() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && grep -qa server.mjs "/proc/$(cat "$PIDF")/cmdline"; }
if [ "${1:-}" = stop ]; then
  if running; then kill "$(cat "$PIDF")"; echo "Stopped."; else echo "Not running."; fi
  rm -f "$PIDF"; exit 0
fi
command -v node >/dev/null || { echo "Node.js 20 or newer is needed."; exit 1; }
if ! running; then
  if curl -m 2 -s -o /dev/null "$URL"; then echo "Port $PORT is used by another program. Try: PORT=4401 ./start.sh"; exit 1; fi
  PORT="$PORT" setsid nohup node server.mjs < /dev/null > "$LOG" 2>&1 &
  echo $! > "$PIDF"
fi
for _ in $(seq 40); do
  if curl -m 2 -fsS "$URL/api/health" >/dev/null 2>&1; then
    echo "Ready: $URL"
    [ -f public/admin.html ] && if [ -f data/admin.json ]; then echo "Admin: $URL/admin"; else echo "Admin: $URL/admin (user: admin, password: cat data/admin-password.txt)"; fi
    exit 0
  fi
  sleep 0.25
done
echo "The server did not answer. Last lines of $LOG:"; tail -n 20 "$LOG"; exit 1
