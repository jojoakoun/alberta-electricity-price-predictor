#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCK="$ROOT/logs/dev-worker.lock"

if [ ! -f "$LOCK" ]; then
    echo "WattWise supervisor is not running."
    exit 0
fi

command -v lsof >/dev/null

PIDS="$(lsof -t "$LOCK" 2>/dev/null || true)"

if [ -z "$PIDS" ]; then
    echo "WattWise supervisor is not running."
    exit 0
fi

# Terminate only the supervisor associated with this project.
for pid in $PIDS; do
    process="$(ps -p "$pid" -o command= 2>/dev/null || true)"

    case "$process" in
        *"-m electricity_predictor.worker.local_development"*)
            ;;
        *)
            echo "Unexpected lock owner. Stop blocked."
            exit 1
            ;;
    esac
done

for pid in $PIDS; do
    kill -TERM "$pid"

    for attempt in $(seq 1 20); do
        if ! kill -0 "$pid" 2>/dev/null; then
            break
        fi
        sleep 1
    done

    if kill -0 "$pid" 2>/dev/null; then
        echo "Supervisor is still shutting down."
        exit 1
    fi
done

echo "WATTWISE_STOPPED=YES"
