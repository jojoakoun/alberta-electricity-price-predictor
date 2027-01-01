#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT"

# Select an available port without stopping unrelated applications.
free_port() {
  python3 - "$1" <<'PYTHON'
import socket
import sys

start = int(sys.argv[1])

for port in range(start, start + 20):
    with socket.socket() as sock:
        try:
            sock.bind(("127.0.0.1", port))
        except OSError:
            continue

        print(port)
        break
else:
    raise SystemExit("No available local port.")
PYTHON
}

API_PORT="$(free_port 8000)"
WEB_PORT="$(free_port 5173)"

cleanup() {
    if [ -n "${API_PID:-}" ]; then
        kill "$API_PID" 2>/dev/null || true
    fi

    if [ -n "${WEB_PID:-}" ]; then
        kill "$WEB_PID" 2>/dev/null || true
    fi

    wait 2>/dev/null || true
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

echo "=== START API ==="
echo "API_PORT=$API_PORT"

# Let the API read the private local .env.
(
    unset DATABASE_URL

    export NODE_ENV=development
    export PORT="$API_PORT"
    export API_HOST=127.0.0.1

    exec node app/server/src/server.js
) &

API_PID=$!

API_URL="http://127.0.0.1:$API_PORT"

READY=NO

for attempt in $(seq 1 15); do
    if curl --noproxy '*' -fsS --max-time 3 \
        "$API_URL/api/v1/health" >/dev/null 2>&1; then
        READY=YES
        break
    fi

    kill -0 "$API_PID" 2>/dev/null || exit 1
    sleep 1
done

if [ "$READY" != "YES" ]; then
    echo "API_HEALTH=FAILED"
    exit 1
fi

echo "API_HEALTH=PASS"

echo "=== START FRONTEND ==="
echo "WEB_PORT=$WEB_PORT"

(
    cd "$ROOT/app/client"

    export WATTWISE_API_PORT="$API_PORT"

    exec node node_modules/vite/bin/vite.js \
        --host 127.0.0.1 \
        --port "$WEB_PORT" \
        --strictPort
) &

WEB_PID=$!

WEB_URL="http://127.0.0.1:$WEB_PORT"

READY=NO

for attempt in $(seq 1 15); do
    if curl --noproxy '*' -fsS --max-time 3 \
        "$WEB_URL/" >/dev/null 2>&1; then
        READY=YES
        break
    fi

    kill -0 "$WEB_PID" 2>/dev/null || exit 1
    sleep 1
done

if [ "$READY" != "YES" ]; then
    echo "FRONTEND_START=FAILED"
    exit 1
fi

echo "=== VERIFY API AND FRONTEND PROXY ==="

for base in "$API_URL" "$WEB_URL"; do
    for route in health now today forecast-reliability; do
        curl --noproxy '*' -fsS --max-time 12 \
            -o /dev/null \
            -w "HTTP %{http_code} | %{url_effective}\n" \
            "$base/api/v1/$route"
    done
done

echo ""
echo "API_AND_PROXY=PASS"
echo "APPLICATION_URL=$WEB_URL"
echo "Press Ctrl+C to stop WattWise."

if command -v open >/dev/null 2>&1; then
    open "$WEB_URL"
fi

while kill -0 "$API_PID" 2>/dev/null &&
      kill -0 "$WEB_PID" 2>/dev/null; do
    sleep 1
done
