import numpy as np
import pandas as pd
import pytest

from electricity_predictor.modeling.lifecycle.probability_calibration import (
    probability_metrics,
    select_f1_threshold,
    should_calibrate,
    split_calibration_data,
    validate_class_support,
)


def test_chronological_calibration_split():
    frame = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=200, freq="h", tz="UTC"
        ),
    })

    calibration, decision = split_calibration_data(frame)

    assert len(calibration) == 76
    assert len(decision) == 100

    assert (
        calibration["datetime_universal_time"].max()
        + pd.Timedelta(hours=24)
        < decision["datetime_universal_time"].min()
    )


def test_duplicate_timestamps_rejected():
    frame = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=200, freq="h", tz="UTC"
        ),
    })

    frame.iloc[1] = frame.iloc[0]

    with pytest.raises(ValueError, match="Duplicate"):
        split_calibration_data(frame)


def test_missing_hour_rejected():
    frame = pd.DataFrame({
        "datetime_universal_time": pd.date_range(
            "2025-01-01", periods=200, freq="h", tz="UTC"
        ),
    })

    frame = frame.drop(index=10)

    with pytest.raises(ValueError, match="contiguous"):
        split_calibration_data(frame)


def test_insufficient_class_support_rejected():
    with pytest.raises(ValueError, match="Insufficient"):
        validate_class_support(pd.Series([0] * 100 + [1] * 5))


def test_single_class_rejected():
    with pytest.raises(ValueError, match="both classes"):
        validate_class_support(pd.Series([0] * 100))


def test_valid_class_support():
    validate_class_support(pd.Series([0] * 100 + [1] * 20))


def test_decision_threshold():
    labels = np.array([0, 0, 1, 1])
    probabilities = np.array([0.1, 0.2, 0.8, 0.9])

    assert select_f1_threshold(labels, probabilities) == 0.8


def test_probability_metrics():
    scores = probability_metrics(
        [0, 1], [0.1, 0.9]
    )

    assert scores["brier"] == pytest.approx(0.01)
    assert scores["average_precision"] == 1.0


def test_calibration_selected_when_brier_improves():
    assert should_calibrate(
        {"brier": 0.05, "average_precision": 0.4},
        {"brier": 0.02, "average_precision": 0.4},
    )


def test_calibration_rejected_when_discrimination_degrades():
    assert not should_calibrate(
        {"brier": 0.05, "average_precision": 0.4},
        {"brier": 0.02, "average_precision": 0.3},
    )


def test_calibration_rejected_when_brier_worsens():
    assert not should_calibrate(
        {"brier": 0.02, "average_precision": 0.4},
        {"brier": 0.05, "average_precision": 0.4},
    )
