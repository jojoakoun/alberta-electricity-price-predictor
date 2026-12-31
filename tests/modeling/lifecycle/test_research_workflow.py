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

def test_canonical_temporal_contract():
    """Ensure all research stages use the existing forecast contract."""
    from electricity_predictor.contracts.columns import (
        SUPPORTED_FORECAST_HORIZONS_HOURS,
        DATETIME_COLUMN,
    )
    from electricity_predictor.modeling.lifecycle import (
        research_temporal,
        research_workflow,
    )

    assert research_temporal.HORIZONS == SUPPORTED_FORECAST_HORIZONS_HOURS
    assert research_temporal.TIME_COLUMN == DATETIME_COLUMN
    assert research_temporal.PURGE_HOURS == 24

    assert (
        research_workflow.validate_hourly
        is research_temporal.validate_hourly
    )


def test_development_split_target_alignment():
    """Reject incorrectly aligned future targets."""
    from electricity_predictor.modeling.lifecycle.research_workflow import (
        HORIZONS,
        TIME_COLUMN,
        _build_development_split,
    )

    times = pd.date_range(
        "2025-01-01", periods=30, freq="h", tz="UTC"
    )
    reference = pd.Series(range(30), index=times)

    frame = pd.DataFrame({
        TIME_COLUMN: times[:2],
        "forecast_price": [10.0, 20.0],
    })

    targets = []

    for horizon in HORIZONS:
        name = f"actual_price_target_{horizon}h"
        targets.append(name)
        frame[name] = reference.iloc[horizon:horizon + 2].to_numpy()

    def build():
        return _build_development_split(
            frame,
            reference,
            ["forecast_price"],
            targets,
            "train",
            times[0],
            times[1],
        )

    assert len(build()) == 2

    frame.loc[0, "actual_price_target_24h"] = 999

    with pytest.raises(AssertionError):
        build()


def test_snapshot_rejects_finalized_price_revision():
    """Preserve every previously finalized actual price."""
    from electricity_predictor.modeling.lifecycle.research_workflow import (
        _validate_snapshot_content,
    )

    historical = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=2, freq="h", tz="UTC"
        ),
        "actual_price": [10.0, 20.0],
        "forecast_price": [11.0, 21.0],
    })

    candidate = historical.copy()

    assert (
        _validate_snapshot_content(historical, candidate)
        == historical["datetime_universal_time"].max()
    )

    candidate.loc[0, "actual_price"] = 15.0

    with pytest.raises(AssertionError):
        _validate_snapshot_content(historical, candidate)


def test_regression_baseline_metrics():
    """Retain the fixed persistence baseline calculation."""
    from electricity_predictor.modeling.lifecycle.research_workflow import (
        _calculate_validation_baselines,
    )

    validation = pd.DataFrame({
        "actual_price_lag_24h": [10.0, 20.0],
        "forecast_price": [15.0, 25.0],
    })

    rows = _calculate_validation_baselines(
        1,
        "regression",
        pd.Series([10.0, 20.0]),
        validation,
        None,
    )

    assert rows[0]["mae"] == 0
    assert rows[0]["rmse"] == 0
    assert rows[1]["mae"] == pytest.approx(5.0)


def test_classification_baseline_metrics():
    """Preserve the strict price-spike threshold for baseline decisions."""
    from electricity_predictor.modeling.lifecycle.research_workflow import (
        _calculate_validation_baselines,
    )

    validation = pd.DataFrame({
        "actual_price_lag_24h": [100.0, 170.0, 200.0, 300.0],
        "forecast_price": [90.0, 100.0, 250.0, 270.0],
    })

    rows = _calculate_validation_baselines(
        1,
        "classification",
        pd.Series([0, 0, 1, 1]),
        validation,
        170.0,
    )

    assert rows[0]["precision"] == 1
    assert rows[0]["recall"] == 1
    assert rows[0]["f1"] == 1
    assert rows[1]["average_precision"] == 1
