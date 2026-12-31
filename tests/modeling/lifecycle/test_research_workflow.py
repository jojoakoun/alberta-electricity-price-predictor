import pandas as pd
import pytest

from electricity_predictor.modeling.lifecycle.research_workflow import (
    validate_hourly,
    validate_temporal_boundaries,
)


def make_boundaries():
    return (
        "2020-01-01T00:00:00Z",
        "2024-12-30T23:00:00Z",
        "2025-01-01T00:00:00Z",
        "2025-12-30T23:00:00Z",
        "2026-01-01T00:00:00Z",
        "2026-06-30T00:00:00Z",
    )


def test_valid_temporal_boundaries():
    validate_temporal_boundaries(*make_boundaries())


def test_training_target_overlap_rejected():
    values = list(make_boundaries())
    values[1] = "2024-12-31T01:00:00Z"

    with pytest.raises(ValueError, match="Training targets"):
        validate_temporal_boundaries(*values)


def test_validation_target_overlap_rejected():
    values = list(make_boundaries())
    values[3] = "2025-12-31T01:00:00Z"

    with pytest.raises(ValueError, match="Validation targets"):
        validate_temporal_boundaries(*values)


def test_timezone_required():
    values = list(make_boundaries())
    values[0] = "2020-01-01 00:00:00"

    with pytest.raises(ValueError, match="timezone-aware"):
        validate_temporal_boundaries(*values)


def test_valid_hourly_series():
    frame = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=48, freq="h", tz="UTC"
        ),
    })

    validate_hourly(frame)


def test_missing_hour_rejected():
    frame = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=48, freq="h", tz="UTC"
        ),
    })

    with pytest.raises(ValueError, match="non-hourly"):
        validate_hourly(frame.drop(index=10))


def test_duplicate_hour_rejected():
    frame = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=48, freq="h", tz="UTC"
        ),
    })

    with pytest.raises(ValueError, match="Duplicate"):
        validate_hourly(pd.concat([frame, frame.iloc[:1]]))


def test_unordered_hour_rejected():
    frame = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=48, freq="h", tz="UTC"
        ),
    })

    with pytest.raises(ValueError, match="Unordered"):
        validate_hourly(frame.iloc[::-1])
