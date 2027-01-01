"""Test the hourly worker scheduling policy."""

from datetime import datetime, timezone

from electricity_predictor.worker.local_development import (
    next_delay,
)


def test_current_hour_schedules_next_refresh():
    now = datetime(2026, 12, 31, 21, 10, tzinfo=timezone.utc)
    source = datetime(2026, 12, 31, 21, 0, tzinfo=timezone.utc)

    assert next_delay(now, source) == 3300


def test_stale_source_requests_retry():
    now = datetime(2026, 12, 31, 21, 10, tzinfo=timezone.utc)
    source = datetime(2026, 12, 31, 20, 0, tzinfo=timezone.utc)

    assert next_delay(now, source) == 300


def test_missing_source_requests_retry():
    now = datetime(2026, 12, 31, 21, 10, tzinfo=timezone.utc)

    assert next_delay(now, None) == 300


def test_new_year_boundary():
    now = datetime(2026, 12, 31, 23, 59, tzinfo=timezone.utc)
    source = datetime(2026, 12, 31, 23, 0, tzinfo=timezone.utc)

    assert next_delay(now, source) == 360
