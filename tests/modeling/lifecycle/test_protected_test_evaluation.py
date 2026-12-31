import pytest

from electricity_predictor.modeling.lifecycle.protected_test_evaluation import (
    regression_metrics,
    classification_metrics,
    regression_eligible,
    classification_eligible,
)


def test_perfect_regression():
    result = regression_metrics(
        [10, 20, 200],
        [10, 20, 200],
        170,
    )

    assert result["mae"] == 0
    assert result["rmse"] == 0
    assert result["spike_mae"] == 0
    assert result["spike_count"] == 1


def test_nonfinite_regression_rejected():
    with pytest.raises(ValueError, match="Non-finite"):
        regression_metrics([10, 20], [10, float("nan")], 170)


def test_classification_metrics():
    result = classification_metrics(
        [0, 0, 1, 1],
        [0.1, 0.2, 0.8, 0.9],
        0.5,
    )

    assert result["f1"] == 1
    assert result["recall"] == 1
    assert result["average_precision"] == 1


def test_invalid_probability_rejected():
    with pytest.raises(ValueError, match="Invalid probabilities"):
        classification_metrics([0, 1], [0.1, 1.5], 0.5)


def test_regression_policy_accepts_improvement():
    assert regression_eligible(
        {"mae": 30, "rmse": 80},
        {"mae": 20, "rmse": 70},
        25,
    )


def test_regression_policy_rejects_rmse_degradation():
    assert not regression_eligible(
        {"mae": 30, "rmse": 80},
        {"mae": 20, "rmse": 90},
        25,
    )


def test_classification_policy_accepts_improvement():
    champion = {
        "average_precision": 0.3,
        "brier": 0.03,
        "f1": 0.4,
        "recall": 0.4,
    }

    challenger = {
        "average_precision": 0.4,
        "brier": 0.02,
        "f1": 0.5,
        "recall": 0.5,
    }

    assert classification_eligible(
        champion, challenger, 0.25
    )


def test_classification_policy_rejects_recall_degradation():
    champion = {
        "average_precision": 0.3,
        "brier": 0.03,
        "f1": 0.4,
        "recall": 0.4,
    }

    challenger = {
        "average_precision": 0.4,
        "brier": 0.02,
        "f1": 0.5,
        "recall": 0.3,
    }

    assert not classification_eligible(
        champion, challenger, 0.25
    )
