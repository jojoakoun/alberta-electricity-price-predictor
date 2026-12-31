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


def test_protected_evaluation_refuses_existing_output(tmp_path):
    """Prevent accidental execution against a completed test evaluation."""
    from electricity_predictor.modeling.lifecycle import (
        protected_test_evaluation as evaluator,
    )

    output = tmp_path / "ml_evaluation" / "protected_test_evaluation"
    output.mkdir(parents=True)

    report = output / "existing.csv"
    report.write_text("preserved")

    with pytest.raises(ValueError, match="already exists"):
        evaluator.run_evaluation(
            tmp_path,
            "2026-01-03T00:00:00Z",
            "2026-01-03T03:00:00Z",
            4,
            "unused-fingerprint",
        )

    assert report.read_text() == "preserved"


def test_protected_evaluation_rejects_changed_manifest(tmp_path):
    """Reject a modified candidate before opening test observations."""
    from electricity_predictor.modeling.lifecycle import (
        protected_test_evaluation as evaluator,
    )

    frozen = tmp_path / "ml_evaluation" / "frozen_candidate"
    frozen.mkdir(parents=True)

    manifest = frozen / "frozen_candidate_manifest.json"
    manifest.write_text("{}")

    with pytest.raises(ValueError, match="fingerprint mismatch"):
        evaluator.run_evaluation(
            tmp_path,
            "2026-01-03T00:00:00Z",
            "2026-01-03T03:00:00Z",
            4,
            "incorrect-fingerprint",
        )

    assert not (
        tmp_path / "ml_evaluation" / "protected_test_evaluation"
    ).exists()


def test_evaluation_orchestration_order(monkeypatch):
    """Ensure integrity validation runs before data loading and inference."""
    from pathlib import Path

    from electricity_predictor.modeling.lifecycle import (
        protected_test_evaluation as evaluator,
    )

    calls = []
    inputs = object()
    artifacts = object()
    test, features, reference = object(), object(), object()
    regression, classification, review, predictions = (
        object(), object(), object(), object()
    )

    def validate(*args):
        calls.append("validate")
        return inputs

    def verify(value):
        assert value is inputs
        calls.append("verify")
        return artifacts

    def prepare(value):
        assert value is inputs
        calls.append("prepare")
        return test, features, reference

    def evaluate(*args):
        assert args == (
            test, features, reference, inputs, artifacts
        )
        calls.append("evaluate")
        return regression, classification, review, predictions

    def save(*args):
        assert args == (
            inputs, regression, classification, review, predictions
        )
        calls.append("save")

    def report(*args):
        assert args == (regression, classification, review)
        calls.append("report")

    monkeypatch.setattr(evaluator, "_validate_inputs", validate)
    monkeypatch.setattr(evaluator, "_verify_artifacts", verify)
    monkeypatch.setattr(evaluator, "_prepare_test_data", prepare)
    monkeypatch.setattr(evaluator, "_evaluate_models", evaluate)
    monkeypatch.setattr(evaluator, "_save_evaluation", save)
    monkeypatch.setattr(evaluator, "_print_evaluation_summary", report)

    evaluator.run_evaluation(
        Path("unused"), "start", "end", 4, "fingerprint"
    )

    assert calls == [
        "validate", "verify", "prepare",
        "evaluate", "save", "report",
    ]
