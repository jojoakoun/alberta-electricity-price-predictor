"""Calibrate frozen live classifiers without using protected test data."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn

from sklearn.calibration import CalibratedClassifierCV
from sklearn.frozen import FrozenEstimator
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    log_loss,
    precision_recall_curve,
    precision_score,
    recall_score,
)

from electricity_predictor.features.live_feature_contract import (
    SELECTED_LIVE_FEATURE_COLUMNS,
)
from electricity_predictor.modeling.live_contract.classification_validation import (
    add_spike_targets,
    fit_classifier,
)
from electricity_predictor.modeling.live_contract.regression_validation import (
    load_live_training_dataset,
)


TIMESTAMP_COLUMN = "datetime_universal_time"
HORIZONS = (1, 3, 6, 12, 24)
MINIMUM_CLASS_SUPPORT = 20
PURGE_HOURS = 24


def sha256(path: Path) -> str:
    """Return the SHA-256 fingerprint of a file."""
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def require(condition: bool, message: str) -> None:
    """Enforce an experimental integrity requirement."""
    if not condition:
        raise ValueError(message)


def split_calibration_data(
    validation: pd.DataFrame,
    purge_hours: int = PURGE_HOURS,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Create chronological calibration and decision-selection periods."""
    require(
        isinstance(purge_hours, int) and purge_hours >= max(HORIZONS),
        "The temporal purge must cover every forecast horizon.",
    )

    ordered = validation.copy()

    ordered[TIMESTAMP_COLUMN] = pd.to_datetime(
        ordered[TIMESTAMP_COLUMN], utc=True, errors="raise"
    )

    ordered = ordered.sort_values(TIMESTAMP_COLUMN)

    require(
        ordered[TIMESTAMP_COLUMN].is_unique,
        "Duplicate validation timestamps.",
    )

    require(
        ordered[TIMESTAMP_COLUMN].diff().dropna().eq(
            pd.Timedelta(hours=1)
        ).all(),
        "Validation timestamps must be hourly and contiguous.",
    )

    midpoint = len(ordered) // 2

    require(
        midpoint > purge_hours,
        "Insufficient calibration observations.",
    )

    calibration = ordered.iloc[:midpoint - purge_hours].copy()
    decision = ordered.iloc[midpoint:].copy()

    require(
        calibration[TIMESTAMP_COLUMN].max()
        + pd.Timedelta(hours=purge_hours)
        < decision[TIMESTAMP_COLUMN].min(),
        "Calibration and decision periods overlap.",
    )

    return calibration, decision


def validate_class_support(
    labels: pd.Series,
    minimum: int = MINIMUM_CLASS_SUPPORT,
) -> None:
    """Reject calibration periods with inadequate binary class support."""
    counts = labels.value_counts()

    require(
        set(counts.index) == {0, 1},
        "Binary labels must contain both classes.",
    )

    require(
        int(counts.min()) >= minimum,
        "Insufficient class support.",
    )


def probability_metrics(y, probabilities) -> dict:
    """Evaluate discrimination and probability reliability."""
    return {
        "brier": float(brier_score_loss(y, probabilities)),
        "log_loss": float(log_loss(y, probabilities, labels=[0, 1])),
        "average_precision": float(
            average_precision_score(y, probabilities)
        ),
    }


def select_f1_threshold(y, probabilities) -> float:
    """Select the highest cutoff among equal maximum-F1 cutoffs."""
    validate_class_support(pd.Series(y), minimum=1)

    precision, recall, thresholds = precision_recall_curve(
        y, probabilities
    )

    p = precision[:-1]
    r = recall[:-1]

    scores = np.divide(
        2 * p * r,
        p + r,
        out=np.zeros_like(p),
        where=(p + r) > 0,
    )

    indices = np.flatnonzero(
        np.isclose(scores, scores.max(), rtol=0, atol=1e-12)
    )

    return float(thresholds[indices[-1]])


def should_calibrate(raw_metrics: dict, calibrated_metrics: dict) -> bool:
    """Require better Brier score without meaningful AP degradation."""
    return (
        calibrated_metrics["brier"] < raw_metrics["brier"]
        and calibrated_metrics["average_precision"]
        >= raw_metrics["average_precision"] - 1e-6
    )


def calibrate_horizon(
    row: dict,
    train: pd.DataFrame,
    calibration: pd.DataFrame,
    decision: pd.DataFrame,
) -> tuple[object, dict]:
    """Train, calibrate, and select a cutoff for one frozen horizon."""
    horizon = int(row["horizon_hours"])
    target = f"is_spike_target_{horizon}h"

    features = list(SELECTED_LIVE_FEATURE_COLUMNS)

    validate_class_support(calibration[target])
    validate_class_support(decision[target])

    raw = fit_classifier(
        candidate=json.loads(row["model_parameters"]),
        train_data=train,
        target_column=target,
    )

    x_cal = calibration[features]
    y_cal = calibration[target]

    x_dec = decision[features]
    y_dec = decision[target]

    raw_p = raw.predict_proba(x_dec)[:, 1]

    calibrated = CalibratedClassifierCV(
        estimator=FrozenEstimator(raw),
        method="sigmoid",
    )

    calibrated.fit(x_cal, y_cal)

    np.testing.assert_allclose(
        raw_p,
        raw.predict_proba(x_dec)[:, 1],
    )

    calibrated_p = calibrated.predict_proba(x_dec)[:, 1]

    raw_metrics = probability_metrics(y_dec, raw_p)
    calibrated_metrics = probability_metrics(y_dec, calibrated_p)

    use_calibration = should_calibrate(
        raw_metrics, calibrated_metrics
    )

    model = calibrated if use_calibration else raw

    probabilities = (
        calibrated_p if use_calibration else raw_p
    )

    threshold = select_f1_threshold(y_dec, probabilities)

    predictions = (probabilities >= threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y_dec, predictions, labels=[0, 1]
    ).ravel()

    constant_brier = float(
        brier_score_loss(
            y_dec,
            np.full(len(y_dec), float(y_cal.mean())),
        )
    )

    chosen_metrics = (
        calibrated_metrics if use_calibration else raw_metrics
    )

    result = {
        "horizon_hours": horizon,
        "model_family": row["model_family"],
        "model_parameters": row["model_parameters"],
        "spike_threshold": float(row["spike_threshold"]),
        "calibration_method": "sigmoid" if use_calibration else "none",
        "raw_brier": raw_metrics["brier"],
        "calibrated_brier": calibrated_metrics["brier"],
        "constant_brier": constant_brier,
        "raw_log_loss": raw_metrics["log_loss"],
        "calibrated_log_loss": calibrated_metrics["log_loss"],
        "raw_average_precision": raw_metrics["average_precision"],
        "calibrated_average_precision":
            calibrated_metrics["average_precision"],
        "decision_threshold": threshold,
        "decision_precision": precision_score(
            y_dec, predictions, zero_division=0
        ),
        "decision_recall": recall_score(
            y_dec, predictions, zero_division=0
        ),
        "decision_f1": f1_score(
            y_dec, predictions, zero_division=0
        ),
        "beats_constant_brier":
            chosen_metrics["brier"] < constant_brier,
        "true_positives": int(tp),
        "false_positives": int(fp),
        "false_negatives": int(fn),
        "true_negatives": int(tn),
        "training_rows": len(train),
        "calibration_rows": len(calibration),
        "threshold_selection_rows": len(decision),
    }

    return model, result


def run_calibration(root: Path, output: Path) -> None:
    """Run the calibration experiment from frozen development manifests."""
    require(not output.exists(), "Output directory already exists.")

    feature_manifest_path = root / "feature_manifest.json"

    manifest = json.loads(feature_manifest_path.read_text())

    require(
        manifest["protected_test_materialized"] is False,
        "Expected protected development-only inputs.",
    )

    features = list(SELECTED_LIVE_FEATURE_COLUMNS)

    require(
        manifest["features"] == features,
        "Feature contract mismatch.",
    )

    datasets = {}

    for name in ("train", "validation"):

        info = manifest["splits"][name]
        path = root / info["file"]

        require(
            sha256(path) == info["sha256"],
            f"Dataset fingerprint mismatch: {name}.",
        )

        datasets[name] = load_live_training_dataset(path)

        require(
            len(datasets[name]) == info["rows"],
            f"Unexpected row count: {name}.",
        )

    selection_root = root / "classification_validation"

    experiment = json.loads(
        (selection_root / "experiment_manifest.json").read_text()
    )

    require(
        experiment["protected_test_used"] is False,
        "Classification selection used protected test data.",
    )

    require(
        experiment["feature_manifest_sha256"]
        == sha256(feature_manifest_path),
        "Classification selection feature manifest mismatch.",
    )

    selection_path = (
        selection_root / "selected_classification_results.csv"
    )

    require(
        sha256(selection_path)
        == experiment["artifacts"][selection_path.name],
        "Classification selection fingerprint mismatch.",
    )

    selected = pd.read_csv(selection_path)

    require(
        sorted(selected["horizon_hours"]) == list(HORIZONS),
        "Incomplete classification selection.",
    )

    require(
        selected["spike_threshold"].nunique() == 1,
        "Classification targets must use a common price threshold.",
    )

    spike_threshold = float(selected["spike_threshold"].iloc[0])

    train = add_spike_targets(
        datasets["train"], spike_threshold
    )

    validation = add_spike_targets(
        datasets["validation"], spike_threshold
    )

    calibration, decision = split_calibration_data(validation)

    require(
        train[TIMESTAMP_COLUMN].max()
        + pd.Timedelta(hours=PURGE_HOURS)
        < calibration[TIMESTAMP_COLUMN].min(),
        "Training targets overlap calibration data.",
    )

    results = []
    models = {}

    for row in selected.to_dict(orient="records"):

        model, result = calibrate_horizon(
            row, train, calibration, decision
        )

        horizon = int(row["horizon_hours"])
        models[horizon] = model
        results.append(result)

        print(
            f"{horizon}h | "
            f"Raw Brier={result['raw_brier']:.6f} | "
            f"Calibrated Brier={result['calibrated_brier']:.6f} | "
            f"Selected={result['calibration_method']}"
        )

    output.mkdir(parents=True)

    for result in results:

        horizon = result["horizon_hours"]
        model = models[horizon]

        path = output / f"challenger_classifier_{horizon}h.joblib"

        joblib.dump(model, path)

        restored = joblib.load(path)

        np.testing.assert_allclose(
            restored.predict_proba(decision[features]),
            model.predict_proba(decision[features]),
        )

        result["artifact_sha256"] = sha256(path)

    pd.DataFrame(results).to_csv(
        output / "calibration_results.csv", index=False
    )

    report = {
        "feature_manifest_sha256":
            sha256(feature_manifest_path),
        "classification_selection_sha256":
            sha256(selection_path),
        "sklearn_version": sklearn.__version__,
        "features": features,
        "spike_threshold": spike_threshold,
        "training_rows": len(train),
        "calibration_rows": len(calibration),
        "threshold_selection_rows": len(decision),
        "purge_hours": PURGE_HOURS,
        "selection_metric": "brier_with_average_precision_guard",
        "threshold_metric": "f1",
        "protected_test_used": False,
        "artifacts": {
            path.name: sha256(path)
            for path in sorted(output.iterdir())
        },
    }

    (output / "calibration_manifest.json").write_text(
        json.dumps(report, indent=2) + "\n"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)

    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)

    args = parser.parse_args()

    run_calibration(args.root, args.output)


if __name__ == "__main__":
    main()
