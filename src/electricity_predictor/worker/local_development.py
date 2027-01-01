"""Coordinate local development servers and scheduled forecasts."""

import argparse
import fcntl
import os
import signal
import subprocess
import sys
import time

from datetime import datetime, timedelta, timezone

import psycopg

from dotenv import dotenv_values
from psycopg.conninfo import conninfo_to_dict

from electricity_predictor.config import PROJECT_ROOT


RETRY_SECONDS = 300
REFRESH_MINUTE = 5
WORKER_TIMEOUT_SECONDS = 180


def local_environment() -> dict[str, str]:
    """Restrict development execution to the local WattWise database."""
    config = dotenv_values(PROJECT_ROOT / ".env")

    database_url = config.get("DATABASE_URL")
    api_key = config.get("AESO_API_SUBSCRIPTION_KEY")

    if not database_url or not api_key:
        raise RuntimeError("Local database or AESO configuration is missing.")

    connection = conninfo_to_dict(database_url)

    if (
        connection.get("host") not in {"localhost", "127.0.0.1", "::1"}
        or connection.get("dbname") != "wattwise_v2"
    ):
        raise RuntimeError("Non-local development database blocked.")

    return {
        **os.environ,
        "DATABASE_URL": database_url,
        "AESO_API_SUBSCRIPTION_KEY": api_key,
    }


def next_delay(now: datetime, source: datetime | None) -> float:
    """Wait until the next market hour or retry incomplete data."""
    current_hour = now.replace(minute=0, second=0, microsecond=0)

    if source is None or source != current_hour:
        return RETRY_SECONDS

    next_refresh = current_hour + timedelta(
        hours=1, minutes=REFRESH_MINUTE
    )

    return (next_refresh - now).total_seconds()


def refresh(environment: dict[str, str]) -> float:
    """Run the existing prediction pipeline and inspect its source hour."""
    log_path = PROJECT_ROOT / "logs" / "operational-worker.log"

    with log_path.open("a", encoding="utf-8") as log:
        print(datetime.now(timezone.utc).isoformat(), file=log, flush=True)

        try:
            subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "electricity_predictor.worker.application_prediction_pipeline",
                ],
                cwd=PROJECT_ROOT,
                env=environment,
                stdout=log,
                stderr=subprocess.STDOUT,
                check=True,
                timeout=WORKER_TIMEOUT_SECONDS,
            )

            with psycopg.connect(environment["DATABASE_URL"]) as conn:
                source = conn.execute(
                    """
                    SELECT MAX(generated_at)
                    FROM prediction_runs
                    WHERE status = 'success'
                    """
                ).fetchone()[0]

            now = datetime.now(timezone.utc)
            delay = next_delay(now, source)

            print(f"WORKER_SOURCE={source}", flush=True)
            print(f"NEXT_REFRESH_SECONDS={int(delay)}", flush=True)

            return delay

        except Exception as error:
            print(f"WORKER_ERROR={type(error).__name__}", file=log)
            print(f"Worker retry in {RETRY_SECONDS} seconds.", flush=True)

            return RETRY_SECONDS


def stop_on_signal(signum, frame) -> None:
    """Allow the supervisor to clean up on termination."""
    raise SystemExit(0)


def main() -> None:
    """Start development servers and serialize local worker execution."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()

    environment = local_environment()

    logs = PROJECT_ROOT / "logs"
    logs.mkdir(exist_ok=True)

    signal.signal(signal.SIGTERM, stop_on_signal)

    with (logs / "dev-worker.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit("A local WattWise supervisor is already running.")

        if args.once:
            delay = refresh(environment)

            if delay == RETRY_SECONDS:
                raise SystemExit("Current worker cycle could not be confirmed.")

            return

        app = subprocess.Popen(
            ["bash", "scripts/dev-app.sh"],
            cwd=PROJECT_ROOT,
            env=environment,
        )

        try:
            next_run = time.monotonic()

            while app.poll() is None:
                if time.monotonic() >= next_run:
                    next_run = time.monotonic() + refresh(environment)

                time.sleep(1)

        except KeyboardInterrupt:
            pass

        finally:
            if app.poll() is None:
                app.terminate()

                try:
                    app.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    app.kill()
                    app.wait()


if __name__ == "__main__":
    main()
