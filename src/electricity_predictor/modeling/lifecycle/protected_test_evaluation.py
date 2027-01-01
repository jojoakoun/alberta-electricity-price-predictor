"""Evaluate frozen research models without retraining or promotion."""

from __future__ import annotations

import argparse
import json
from dataclasses import dataclass
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    log_loss,
    mean_absolute_error,
    precision_score,
    recall_score,
    root_mean_squared_error,
)

from electricity_predictor.features.live_feature_contract import (
    SELECTED_LIVE_FEATURE_COLUMNS,
)
from electricity_predictor.modeling.live_contract.live_model_datasets import (
    load_live_feature_source,
    build_live_modeling_dataset,
)
from electricity_predictor.modeling.lifecycle.research_integrity import require, sha256
from electricity_predictor.modeling.lifecycle.research_temporal import (
    validate_hourly,
)
from electricity_predictor.modeling.lifecycle.champion_challenger_comparison import (
    validate_features,
)


from electricity_predictor.contracts.columns import (
    DATETIME_COLUMN as TIME_COLUMN,
    SUPPORTED_FORECAST_HORIZONS_HOURS as HORIZONS,
)


def regression_metrics(y, predictions, spike_threshold):

    """Calculate regression performance for a forecast horizon."""
    y = np.asarray(y, dtype=float)
    predictions = np.asarray(predictions, dtype=float)

    require(
        len(y) == len(predictions) and len(y) > 0,
        "Regression prediction length mismatch.",
    )

    require(
        np.isfinite(y).all() and np.isfinite(predictions).all(),
        "Non-finite regression values.",
    )

    spikes = y > spike_threshold

    return {
        "mae": float(mean_absolute_error(y, predictions)),
        "rmse": float(root_mean_squared_error(y, predictions)),
        "spike_mae": (
            float(mean_absolute_error(y[spikes], predictions[spikes]))
            if spikes.any()
            else None
        ),
        "spike_count": int(spikes.sum()),
    }


def classification_metrics(y, probabilities, threshold):

    """Evaluate spike probabilities and threshold-based decisions."""
    y = np.asarray(y)
    probabilities = np.asarray(probabilities, dtype=float)

    require(set(np.unique(y)) == {0, 1}, "Both classes required.")

    require(
        len(y) == len(probabilities)
        and np.isfinite(probabilities).all()
        and ((probabilities >= 0) & (probabilities <= 1)).all(),
        "Invalid probabilities.",
    )

    require(
        np.isfinite(threshold) and 0 <= threshold <= 1,
        "Invalid decision threshold.",
    )

    predicted = (probabilities >= threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y, predicted, labels=[0, 1]
    ).ravel()

    return {
        "average_precision": float(
            average_precision_score(y, probabilities)
        ),
        "brier": float(brier_score_loss(y, probabilities)),
        "log_loss": float(
            log_loss(y, probabilities, labels=[0, 1])
        ),
        "precision": float(
            precision_score(y, predicted, zero_division=0)
        ),
        "recall": float(
            recall_score(y, predicted, zero_division=0)
        ),
        "f1": float(
            f1_score(y, predicted, zero_division=0)
        ),
        "decision_threshold": float(threshold),
        "true_positives": int(tp),
        "false_positives": int(fp),
        "false_negatives": int(fn),
        "true_negatives": int(tn),
    }


def regression_eligible(champion, challenger, best_baseline_mae):
    """Apply the frozen regression shadow-review policy."""
    return (
        challenger["mae"] < champion["mae"]
        and challenger["rmse"] <= champion["rmse"]
        and challenger["mae"] < best_baseline_mae
    )


def classification_eligible(champion, challenger, best_baseline_ap):
    """Apply the frozen classification shadow-review policy."""
    return (
        challenger["average_precision"]
        >= champion["average_precision"]
        and challenger["brier"] <= champion["brier"]
        and challenger["average_precision"] > best_baseline_ap
        and challenger["f1"] >= champion["f1"]
        and challenger["recall"] >= champion["recall"]
    )


def verified_model(path, expected_hash):

    """Load a model after verifying its recorded fingerprint."""
    require(
        sha256(path) == expected_hash,
        f"Model fingerprint mismatch: {path}",
    )

    return joblib.load(path)


def positive_probabilities(model, features):

    """Extract probabilities associated with the positive class."""
    require(
        list(model.classes_) == [0, 1],
        "Unexpected classifier class order.",
    )

    return model.predict_proba(features)[:, 1]


@dataclass(frozen=True)
class EvaluationInputs:
    """Validated paths, feature contract, and test boundaries."""

    frozen: Path
    output: Path
    manifest: dict
    features: list[str]
    source_path: Path
    start: pd.Timestamp
    end: pd.Timestamp
    expected_rows: int
    frozen_manifest_hash: str


@dataclass(frozen=True)
class VerifiedArtifacts:
    """Model inventory and metadata verified against the manifest."""

    champion_inventory: dict
    cls_metadata: pd.DataFrame
    spike_threshold: float


def _validate_inputs(
    snapshot: Path,
    test_start: str,
    test_end: str,
    expected_rows: int,
    frozen_manifest_hash: str,
) -> EvaluationInputs:
    """Validate immutable inputs before loading test observations."""
    root = snapshot / "ml_evaluation"

    frozen = root / "frozen_candidate"

    output = root / "protected_test_evaluation"

    require(
        not output.exists(),
        "Protected test evaluation already exists.",
    )

    frozen_path = frozen / "frozen_candidate_manifest.json"

    require(
        sha256(frozen_path) == frozen_manifest_hash,
        "Frozen candidate fingerprint mismatch.",
    )

    manifest = json.loads(frozen_path.read_text())

    require(
        manifest["protected_test_used"] is False,
        "Expected a pre-test candidate manifest.",
    )

    require(
        manifest["evaluation_policy"]["automatic_promotion"] is False,
        "Automatic promotion is not permitted.",
    )

    feature_manifest_path = root / "feature_manifest.json"

    require(
        sha256(feature_manifest_path)
        == manifest["feature_manifest_sha256"],
        "Feature manifest mismatch.",
    )

    feature_manifest = json.loads(
        feature_manifest_path.read_text()
    )

    source_path = snapshot / "historical_candidate.csv"

    require(
        sha256(source_path) == feature_manifest["source_sha256"],
        "Historical snapshot mismatch.",
    )

    require(
        sha256(snapshot / "evaluation_contract.json")
        == feature_manifest["evaluation_contract_sha256"],
        "Evaluation contract mismatch.",
    )

    features = list(SELECTED_LIVE_FEATURE_COLUMNS)

    require(
        features == manifest["features"],
        "Model feature contract mismatch.",
    )

    start = pd.Timestamp(test_start)
    end = pd.Timestamp(test_end)

    require(
        start.tzinfo is not None and end.tzinfo is not None,
        "Timezone-aware test boundaries required.",
    )

    require(
        0 < expected_rows
        and len(pd.date_range(start, end, freq="h")) == expected_rows,
        "Invalid protected test population.",
    )

    validation_end = pd.Timestamp(
        feature_manifest["splits"]["validation"]["end"]
    )

    require(
        start > validation_end + pd.Timedelta(hours=24),
        "Protected test overlaps development targets.",
    )

    return EvaluationInputs(
        frozen, output, manifest, features, source_path,
        start, end, expected_rows, frozen_manifest_hash,
    )


def _verify_artifacts(
    inputs: EvaluationInputs,
) -> VerifiedArtifacts:
    """Verify champion and challenger artifacts before evaluation."""
    frozen, manifest, start = (
        inputs.frozen, inputs.manifest, inputs.start
    )

    print("\n=== VERIFY ALL FROZEN CANDIDATE ARTIFACTS ===")

    for name, expected_hash in manifest["candidate_artifacts"].items():

        require(
            sha256(frozen / name) == expected_hash,
            f"Candidate artifact changed: {name}",
        )

    champion_inventory = {
        (item["task"], item["horizon_hours"]): item
        for item in manifest["champion_inventory"]
    }

    require(len(champion_inventory) == 10, "Incomplete champion models.")

    for item in champion_inventory.values():

        path = Path(item["path"])

        require(
            sha256(path) == item["sha256"],
            "Champion artifact fingerprint mismatch.",
        )

        metadata_path = (
            path.parent
            / f"selected_{item['task']}_model_metadata.csv"
        )

        require(
            sha256(metadata_path) == item["metadata_sha256"],
            "Champion metadata fingerprint mismatch.",
        )

        require(
            pd.Timestamp(item["training_end_utc"])
            + pd.Timedelta(hours=24) < start,
            "Champion training overlaps protected test.",
        )

    cls_metadata = pd.read_csv(
        frozen / "classification/classification_metadata.csv"
    ).set_index("horizon_hours")

    spike_threshold = float(manifest["spike_threshold"])

    require(
        np.allclose(cls_metadata["spike_threshold"], spike_threshold),
        "Challenger spike definition mismatch.",
    )

    print("CHAMPION_AND_CHALLENGER_ARTIFACTS=VERIFIED")

    return VerifiedArtifacts(
        champion_inventory, cls_metadata, spike_threshold
    )


def _prepare_test_data(
    inputs: EvaluationInputs,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series]:
    """Build and validate the protected feature and target population."""
    source_path, features = inputs.source_path, inputs.features
    start, end, expected_rows = (
        inputs.start, inputs.end, inputs.expected_rows
    )

    print("\n=== OPEN PROTECTED TEST DATA ===")

    source = load_live_feature_source(source_path)

    validate_hourly(source)

    cutoff = end + pd.Timedelta(hours=24)

    source = source.loc[source[TIME_COLUMN] <= cutoff].copy()

    require(
        source[TIME_COLUMN].max() == cutoff,
        "Incomplete final target coverage.",
    )

    engineered = build_live_modeling_dataset(source)

    test = engineered.loc[
        engineered[TIME_COLUMN].between(start, end)
    ].copy().reset_index(drop=True)

    require(
        len(test) == expected_rows,
        "Protected test row count mismatch.",
    )

    require(
        pd.DatetimeIndex(test[TIME_COLUMN]).equals(
            pd.date_range(start, end, freq="h")
        ),
        "Protected test timestamps changed.",
    )

    x = validate_features(test, features)

    require(
        np.isfinite(x.to_numpy(dtype=float)).all(),
        "Invalid protected test features.",
    )

    reference = source.set_index(TIME_COLUMN)["actual_price"]

    print("Test rows:", len(test))

    return test, x, reference


def _resolve_model_artifacts(
    name: str,
    horizon: int,
    inputs: EvaluationInputs,
    artifacts: VerifiedArtifacts,
) -> tuple[Path, str, Path, str, float]:
    """Resolve frozen model paths, fingerprints and thresholds."""
    frozen, manifest = inputs.frozen, inputs.manifest
    champion_inventory = artifacts.champion_inventory
    cls_metadata = artifacts.cls_metadata
    spike_threshold = artifacts.spike_threshold

    if name == "champion":

        reg_item = champion_inventory[("regression", horizon)]
        cls_item = champion_inventory[("classification", horizon)]

        reg_path = Path(reg_item["path"])
        cls_path = Path(cls_item["path"])

        reg_hash = reg_item["sha256"]
        cls_hash = cls_item["sha256"]

        metadata = pd.read_csv(
            cls_path.parent
            / "selected_classification_model_metadata.csv"
        ).set_index("horizon_hours")

        row = metadata.loc[horizon]

        require(
            np.isclose(row["spike_threshold"], spike_threshold),
            "Champion spike definition mismatch.",
        )

        threshold = float(row["decision_threshold"])

    else:

        reg_rel = (
            f"regression/live_regression_model_{horizon}h.joblib"
        )

        cls_rel = (
            f"classification/challenger_classifier_{horizon}h.joblib"
        )

        reg_path = frozen / reg_rel
        cls_path = frozen / cls_rel

        reg_hash = manifest["candidate_artifacts"][reg_rel]
        cls_hash = manifest["candidate_artifacts"][cls_rel]

        threshold = float(
            cls_metadata.loc[horizon, "decision_threshold"]
        )


    return reg_path, reg_hash, cls_path, cls_hash, threshold


def _evaluate_horizon(
    horizon: int,
    test: pd.DataFrame,
    x: pd.DataFrame,
    reference: pd.Series,
    inputs: EvaluationInputs,
    artifacts: VerifiedArtifacts,
) -> tuple[list[dict], list[dict], dict, dict]:
    """Evaluate baselines and frozen models for one forecast horizon."""
    spike_threshold = artifacts.spike_threshold
    prediction_log = {}
    regression_rows = []
    classification_rows = []
    decisions = []

    y = test[f"actual_price_target_{horizon}h"].to_numpy()

    expected = reference.reindex(
        test[TIME_COLUMN] + pd.Timedelta(hours=horizon)
    ).to_numpy()

    np.testing.assert_allclose(y, expected, rtol=1e-9, atol=1e-9)

    labels = (y > spike_threshold).astype(int)

    require(
        set(np.unique(labels)) == {0, 1},
        "Insufficient protected-test class support.",
    )

    prediction_log[f"actual_price_{horizon}h"] = y
    prediction_log[f"actual_spike_{horizon}h"] = labels

    regression_result = {}
    classification_result = {}

    baseline_maes = []
    baseline_aps = []

    for baseline, column in (
        ("observed_persistence", "actual_price_lag_24h"),
        ("aeso_forecast_persistence", "forecast_price"),
    ):

        scores = test[column].to_numpy()

        reg = regression_metrics(y, scores, spike_threshold)

        regression_rows.append({
            "horizon_hours": horizon,
            "model": baseline,
            **reg,
        })

        ap = float(average_precision_score(labels, scores))

        classification_rows.append({
            "horizon_hours": horizon,
            "model": baseline,
            "average_precision": ap,
        })

        baseline_maes.append(reg["mae"])
        baseline_aps.append(ap)

    for name in ("champion", "challenger"):

        reg_path, reg_hash, cls_path, cls_hash, threshold = (
            _resolve_model_artifacts(
                name, horizon, inputs, artifacts
            )
        )

        reg_model = verified_model(reg_path, reg_hash)
        cls_model = verified_model(cls_path, cls_hash)

        prices = reg_model.predict(x)

        probabilities = positive_probabilities(cls_model, x)

        reg = regression_metrics(y, prices, spike_threshold)
        cls = classification_metrics(labels, probabilities, threshold)

        regression_result[name] = reg
        classification_result[name] = cls

        regression_rows.append({
            "horizon_hours": horizon,
            "model": name,
            **reg,
        })

        classification_rows.append({
            "horizon_hours": horizon,
            "model": name,
            **cls,
        })

        prediction_log[f"{name}_price_{horizon}h"] = prices

        prediction_log[
            f"{name}_spike_probability_{horizon}h"
        ] = probabilities

        prediction_log[
            f"{name}_spike_prediction_{horizon}h"
        ] = (probabilities >= threshold).astype(int)

    reg_ok = regression_eligible(
        regression_result["champion"],
        regression_result["challenger"],
        min(baseline_maes),
    )

    cls_ok = classification_eligible(
        classification_result["champion"],
        classification_result["challenger"],
        max(baseline_aps),
    )

    decisions.append({
        "horizon_hours": horizon,
        "test_spikes": int(labels.sum()),
        "regression_shadow_eligible": reg_ok,
        "classification_shadow_eligible": cls_ok,
    })

    return (
        regression_rows,
        classification_rows,
        decisions[0],
        prediction_log,
    )


def _evaluate_models(
    test: pd.DataFrame,
    x: pd.DataFrame,
    reference: pd.Series,
    inputs: EvaluationInputs,
    artifacts: VerifiedArtifacts,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Collect per-horizon metrics, decisions and predictions."""

    prediction_log = pd.DataFrame({
        TIME_COLUMN: test[TIME_COLUMN],
        "observed_persistence": test["actual_price_lag_24h"],
        "aeso_forecast_persistence": test["forecast_price"],
    })

    regression_rows = []
    classification_rows = []
    decisions = []

    for horizon in HORIZONS:
        reg, cls, decision, predictions = _evaluate_horizon(
            horizon, test, x, reference, inputs, artifacts
        )

        regression_rows.extend(reg)
        classification_rows.extend(cls)
        decisions.append(decision)

        for column, values in predictions.items():
            prediction_log[column] = values

    regression = pd.DataFrame(regression_rows)
    classification = pd.DataFrame(classification_rows)
    review = pd.DataFrame(decisions)

    return regression, classification, review, prediction_log


def _save_evaluation(
    inputs: EvaluationInputs,
    regression: pd.DataFrame,
    classification: pd.DataFrame,
    review: pd.DataFrame,
    prediction_log: pd.DataFrame,
) -> None:
    """Persist evaluation outputs and artifact fingerprints."""
    output = inputs.output
    start, end = inputs.start, inputs.end
    expected_rows = inputs.expected_rows
    frozen_manifest_hash = inputs.frozen_manifest_hash

    output.mkdir()

    regression.to_csv(
        output / "regression_test_metrics.csv", index=False
    )

    classification.to_csv(
        output / "classification_test_metrics.csv", index=False
    )

    prediction_log.to_csv(
        output / "retrospective_test_predictions.csv", index=False
    )

    review.to_csv(
        output / "shadow_review_decisions.csv", index=False
    )

    evaluation_manifest = {
        "frozen_candidate_sha256": frozen_manifest_hash,
        "test_start": str(start),
        "test_end": str(end),
        "test_rows": expected_rows,
        "evaluation_type": "retrospective",
        "protected_test_used": True,
        "models_retrained": False,
        "automatic_promotion": False,
        "artifacts": {
            path.name: sha256(path)
            for path in sorted(output.iterdir())
        },
    }

    (output / "test_evaluation_manifest.json").write_text(
        json.dumps(evaluation_manifest, indent=2) + "\n"
    )


def _print_evaluation_summary(
    regression: pd.DataFrame,
    classification: pd.DataFrame,
    review: pd.DataFrame,
) -> None:
    """Display completed evaluation and shadow-review decisions."""

    print("\n=== FINAL REGRESSION COMPARISON ===")

    print(regression.round(6).to_string(index=False))

    print("\n=== FINAL CLASSIFICATION COMPARISON ===")

    print(classification.round(6).to_string(index=False))

    print("\n=== FROZEN POLICY SHADOW REVIEW ===")

    print(review.to_string(index=False))

    print("\n=== FINAL ACCEPTANCE ===")
    print("PROTECTED_TEST_EVALUATED=YES")
    print("REGRESSION_MODELS_EVALUATED=10")
    print("CLASSIFICATION_MODELS_EVALUATED=10")
    print("RETROSPECTIVE_PREDICTIONS_SAVED=YES")
    print("MODELS_RETRAINED=NO")
    print("MODELS_PROMOTED=NO")
    print("DEPLOYMENT_MODIFIED=NO")


def run_evaluation(
    snapshot: Path,
    test_start: str,
    test_end: str,
    expected_rows: int,
    frozen_manifest_hash: str,
) -> None:
    """Orchestrate protected evaluation without retraining or promotion."""
    inputs = _validate_inputs(
        snapshot, test_start, test_end, expected_rows, frozen_manifest_hash
    )
    artifacts = _verify_artifacts(inputs)
    test, x, reference = _prepare_test_data(inputs)
    regression, classification, review, prediction_log = _evaluate_models(
        test, x, reference, inputs, artifacts
    )
    _save_evaluation(inputs, regression, classification, review, prediction_log)
    _print_evaluation_summary(regression, classification, review)


def main():

    """Parse command-line arguments and execute the requested workflow."""
    parser = argparse.ArgumentParser(description=__doc__)

    parser.add_argument("--snapshot", type=Path, required=True)
    parser.add_argument("--test-start", required=True)
    parser.add_argument("--test-end", required=True)
    parser.add_argument("--expected-rows", type=int, required=True)
    parser.add_argument("--manifest-sha256", required=True)

    args = parser.parse_args()

    run_evaluation(
        args.snapshot,
        args.test_start,
        args.test_end,
        args.expected_rows,
        args.manifest_sha256,
    )


if __name__ == "__main__":
    main()
