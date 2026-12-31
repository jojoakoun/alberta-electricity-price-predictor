"""Reproducible research orchestration without production mutation."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
import sklearn

from sklearn.metrics import (
    average_precision_score,
    f1_score,
    mean_absolute_error,
    precision_score,
    recall_score,
    root_mean_squared_error,
)

from electricity_predictor.data.aeso_api import (
    fetch_pool_price_report,
    normalize_pool_price_report,
)
from electricity_predictor.data.pipeline import (
    combine_historical_and_api_data,
)
from electricity_predictor.features.live_feature_contract import (
    SELECTED_LIVE_FEATURE_COLUMNS,
)
from electricity_predictor.modeling.live_contract.live_model_datasets import (
    load_live_feature_source,
    build_live_modeling_dataset,
)
from electricity_predictor.modeling.live_contract.regression_validation import (
    load_live_training_dataset,
    evaluate_horizon as evaluate_regression_horizon,
)
from electricity_predictor.modeling.live_contract.classification_validation import (
    add_spike_targets,
    evaluate_horizon as evaluate_classification_horizon,
)
from electricity_predictor.modeling.classification.spike_definition import (
    calculate_iqr_spike_threshold,
)
from electricity_predictor.modeling.lifecycle.probability_calibration import run_calibration
from electricity_predictor.modeling.lifecycle.research_integrity import require, sha256


TIME_COLUMN = "datetime_universal_time"
HORIZONS = (1, 3, 6, 12, 24)
PURGE_HOURS = max(HORIZONS)


def validate_hourly(frame: pd.DataFrame) -> None:
    """Reject duplicate, unordered, or non-hourly timestamps."""
    times = pd.to_datetime(frame[TIME_COLUMN], utc=True)

    require(len(times) > 0, "Empty dataset.")
    require(not times.isna().any(), "Missing timestamps.")
    require(times.is_unique, "Duplicate timestamps.")
    require(
        times.is_monotonic_increasing,
        "Unordered timestamps.",
    )
    require(
        times.diff().dropna().eq(pd.Timedelta(hours=1)).all(),
        "Missing or non-hourly observations.",
    )


def validate_temporal_boundaries(
    train_start,
    train_end,
    validation_start,
    validation_end,
    test_start,
    test_end,
) -> None:
    """Require separate chronological feature and target periods."""
    values = [
        pd.Timestamp(value)
        for value in (
            train_start, train_end,
            validation_start, validation_end,
            test_start, test_end,
        )
    ]

    require(
        all(value.tzinfo is not None for value in values),
        "All split timestamps must be timezone-aware.",
    )

    values = [value.tz_convert("UTC") for value in values]

    require(
        all(left <= right for left, right in zip(values, values[1:])),
        "Invalid chronological boundaries.",
    )

    require(
        all(value == value.floor("h") for value in values),
        "Split boundaries must align with hourly observations.",
    )

    a, b, c, d, e, f = values

    require(
        b + pd.Timedelta(hours=PURGE_HOURS) < c,
        "Training targets overlap validation.",
    )

    require(
        d + pd.Timedelta(hours=PURGE_HOURS) < e,
        "Validation targets overlap protected test.",
    )


def build_snapshot(
    historical_path: Path,
    output: Path,
    start_date: str,
    end_date: str,
    report_path: Path | None = None,
) -> None:
    """Create an immutable research snapshot using existing ingestion."""
    require(not output.exists(), "Snapshot directory already exists.")

    require(
        pd.Timestamp(start_date) <= pd.Timestamp(end_date),
        "Invalid API date range.",
    )

    historical_hash = sha256(historical_path)

    historical = load_live_feature_source(historical_path)

    report = (
        json.loads(report_path.read_text())
        if report_path is not None
        else fetch_pool_price_report(start_date, end_date)
    )

    api = normalize_pool_price_report(report)

    combined = combine_historical_and_api_data(
        historical_data=historical,
        api_data=api,
    )

    validate_hourly(combined)

    previous = historical.copy()
    candidate = combined.copy()

    for frame in (previous, candidate):
        frame[TIME_COLUMN] = pd.to_datetime(
            frame[TIME_COLUMN], utc=True
        )

    old = previous.set_index(TIME_COLUMN)
    new = candidate.set_index(TIME_COLUMN)

    finalized = old["actual_price"].dropna()

    np.testing.assert_allclose(
        new["actual_price"].reindex(finalized.index).to_numpy(),
        finalized.to_numpy(),
        rtol=0,
        atol=0,
    )

    require(
        not candidate["forecast_price"].isna().any(),
        "Missing forecast prices.",
    )

    require(
        np.isfinite(candidate["forecast_price"]).all(),
        "Non-finite forecast prices.",
    )

    latest_finalized = candidate.loc[
        candidate["actual_price"].notna(), TIME_COLUMN
    ].max()

    require(pd.notna(latest_finalized), "No finalized prices.")

    require(
        not candidate.loc[
            candidate[TIME_COLUMN] <= latest_finalized,
            "actual_price",
        ].isna().any(),
        "Internal missing actual prices.",
    )

    require(
        sha256(historical_path) == historical_hash,
        "Historical source changed during snapshot creation.",
    )

    output.mkdir(parents=True)

    data_path = output / "historical_candidate.csv"
    api_path = output / "aeso_response.json"

    combined.to_csv(data_path, index=False)

    api_path.write_text(
        json.dumps(report, indent=2) + "\n"
    )

    manifest = {
        "historical_source_sha256": historical_hash,
        "candidate_sha256": sha256(data_path),
        "api_response_sha256": sha256(api_path),
        "requested_start_date": start_date,
        "requested_end_date": end_date,
        "rows": len(combined),
        "latest_finalized_utc": str(latest_finalized),
        "forecast_revision_policy": "latest_non_null_forecast",
        "evaluation_type": "retrospective",
    }

    (output / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n"
    )


def prepare_development(
    source_path: Path,
    contract_path: Path,
    output: Path,
    train_start,
    train_end,
    validation_start,
    validation_end,
    test_start,
    test_end,
    expected_source_hash: str,
    expected_contract_hash: str,
) -> None:
    """Materialize complete development features without test evaluation."""
    require(not output.exists(), "Development output already exists.")

    require(
        sha256(source_path) == expected_source_hash,
        "Historical snapshot fingerprint mismatch.",
    )

    require(
        sha256(contract_path) == expected_contract_hash,
        "Evaluation contract fingerprint mismatch.",
    )

    validate_temporal_boundaries(
        train_start, train_end,
        validation_start, validation_end,
        test_start, test_end,
    )

    source = load_live_feature_source(source_path)

    validate_hourly(source)

    cutoff = (
        pd.Timestamp(validation_end)
        + pd.Timedelta(hours=PURGE_HOURS)
    )

    development = source.loc[
        source[TIME_COLUMN] <= cutoff
    ].copy()

    require(
        development[TIME_COLUMN].max() == cutoff,
        "Incomplete development target coverage.",
    )

    engineered = build_live_modeling_dataset(development)

    features = list(SELECTED_LIVE_FEATURE_COLUMNS)

    targets = [
        f"actual_price_target_{h}h"
        for h in HORIZONS
    ]

    reference = development.set_index(TIME_COLUMN)["actual_price"]

    splits = {}

    for name, start, end in (
        ("train", train_start, train_end),
        ("validation", validation_start, validation_end),
    ):

        start = pd.Timestamp(start)
        end = pd.Timestamp(end)

        frame = engineered.loc[
            engineered[TIME_COLUMN].between(start, end)
        ].copy()

        frame = frame.sort_values(TIME_COLUMN).reset_index(drop=True)

        expected = pd.date_range(start, end, freq="h")

        require(
            pd.DatetimeIndex(frame[TIME_COLUMN]).equals(expected),
            f"Incomplete {name} timestamps.",
        )

        require(
            np.isfinite(
                frame[features + targets].to_numpy(dtype=float)
            ).all(),
            f"Invalid {name} features or targets.",
        )

        for horizon, target in zip(HORIZONS, targets):

            future_times = (
                frame[TIME_COLUMN]
                + pd.Timedelta(hours=horizon)
            )

            expected_target = reference.reindex(
                future_times
            ).to_numpy()

            np.testing.assert_allclose(
                frame[target].to_numpy(),
                expected_target,
                rtol=1e-9,
                atol=1e-9,
            )

        splits[name] = frame

    output.mkdir(parents=True)

    manifest = {
        "source_sha256": expected_source_hash,
        "evaluation_contract_sha256": expected_contract_hash,
        "features": features,
        "horizons": list(HORIZONS),
        "targets": targets,
        "protected_test_materialized": False,
        "evaluation_type": "retrospective",
        "splits": {},
    }

    for name, frame in splits.items():

        path = output / f"{name}.csv"

        frame.to_csv(path, index=False)

        manifest["splits"][name] = {
            "file": path.name,
            "rows": len(frame),
            "sha256": sha256(path),
            "start": str(frame[TIME_COLUMN].min()),
            "end": str(frame[TIME_COLUMN].max()),
        }

        print(f"PASS: {name} | Rows={len(frame)}")

    (output / "feature_manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n"
    )


def load_development(root: Path) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Restore verified development datasets from their manifest."""
    manifest = json.loads(
        (root / "feature_manifest.json").read_text()
    )

    require(
        manifest["protected_test_materialized"] is False,
        "Expected development-only inputs.",
    )

    require(
        manifest["features"] == list(SELECTED_LIVE_FEATURE_COLUMNS),
        "Feature contract mismatch.",
    )

    datasets = []

    for name in ("train", "validation"):

        info = manifest["splits"][name]
        path = root / info["file"]

        require(
            sha256(path) == info["sha256"],
            f"Fingerprint mismatch: {name}.",
        )

        frame = load_live_training_dataset(path)

        require(
            len(frame) == info["rows"],
            f"Row count mismatch: {name}.",
        )

        validate_hourly(frame)
        datasets.append(frame)

    train, validation = datasets

    require(
        train[TIME_COLUMN].max()
        + pd.Timedelta(hours=PURGE_HOURS)
        < validation[TIME_COLUMN].min(),
        "Overlapping development targets.",
    )

    return train, validation


def run_tuning(
    root: Path,
    task: str,
    spike_threshold: float | None = None,
) -> None:
    """Reuse existing tuning functions and persist experiment outputs."""
    require(
        task in ("regression", "classification"),
        "Unsupported tuning task.",
    )

    output = root / f"{task}_validation"

    require(not output.exists(), "Tuning output already exists.")

    train, validation = load_development(root)

    if task == "classification":

        require(
            spike_threshold is not None
            and np.isfinite(spike_threshold),
            "A fixed classification price threshold is required.",
        )

        current_iqr = calculate_iqr_spike_threshold(
            train["actual_price"]
        )

        train = add_spike_targets(train, spike_threshold)

        validation = add_spike_targets(
            validation, spike_threshold
        )

    results = []
    baselines = []

    for horizon in HORIZONS:

        if task == "regression":

            result = evaluate_regression_horizon(
                horizon_hours=horizon,
                train_data=train,
                validation_data=validation,
                gap_hours=PURGE_HOURS,
            )

            target = validation[
                f"actual_price_target_{horizon}h"
            ]

        else:

            result = evaluate_classification_horizon(
                horizon_hours=horizon,
                train_data=train,
                validation_data=validation,
                spike_threshold=spike_threshold,
                gap_hours=PURGE_HOURS,
            )

            target = validation[
                f"is_spike_target_{horizon}h"
            ]

        results.append(result)

        for name, column in (
            ("observed_persistence", "actual_price_lag_24h"),
            ("aeso_forecast_persistence", "forecast_price"),
        ):

            scores = validation[column]

            baseline = {
                "horizon_hours": horizon,
                "model": name,
            }

            if task == "regression":

                baseline.update({
                    "mae": mean_absolute_error(target, scores),
                    "rmse": root_mean_squared_error(target, scores),
                })

            else:

                predictions = (
                    scores > spike_threshold
                ).astype(int)

                baseline.update({
                    "precision": precision_score(
                        target, predictions, zero_division=0
                    ),
                    "recall": recall_score(
                        target, predictions, zero_division=0
                    ),
                    "f1": f1_score(
                        target, predictions, zero_division=0
                    ),
                    "average_precision":
                        average_precision_score(target, scores),
                    "no_skill_average_precision": float(target.mean()),
                })

            baselines.append(baseline)

    output.mkdir()

    pd.DataFrame(results).to_csv(
        output / f"selected_{task}_results.csv",
        index=False,
    )

    pd.DataFrame(baselines).to_csv(
        output / f"{task}_baselines.csv",
        index=False,
    )

    manifest = {
        "feature_manifest_sha256":
            sha256(root / "feature_manifest.json"),
        "sklearn_version": sklearn.__version__,
        "cv_folds": 3,
        "cv_gap_hours": PURGE_HOURS,
        "selection_metric":
            "cv_mae" if task == "regression" else "cv_pr_auc",
        "protected_test_used": False,
        "evaluation_type": "retrospective",
        "artifacts": {
            path.name: sha256(path)
            for path in sorted(output.iterdir())
        },
    }

    if task == "classification":
        manifest.update({
            "spike_threshold": spike_threshold,
            "current_training_iqr_threshold": current_iqr,
        })

    (output / "experiment_manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n"
    )


def main() -> None:

    """Parse command-line arguments and execute the requested workflow."""
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)

    refresh = commands.add_parser("refresh")

    refresh.add_argument("--historical", type=Path, required=True)
    refresh.add_argument("--output", type=Path, required=True)
    refresh.add_argument("--start-date", required=True)
    refresh.add_argument("--end-date", required=True)
    refresh.add_argument("--api-response", type=Path)

    prepare = commands.add_parser("prepare")

    prepare.add_argument("--source", type=Path, required=True)
    prepare.add_argument("--contract", type=Path, required=True)
    prepare.add_argument("--output", type=Path, required=True)
    prepare.add_argument("--source-sha256", required=True)
    prepare.add_argument("--contract-sha256", required=True)

    for name in (
        "train-start", "train-end",
        "validation-start", "validation-end",
        "test-start", "test-end",
    ):
        prepare.add_argument(f"--{name}", required=True)

    tune = commands.add_parser("tune")
    tune.add_argument("--root", type=Path, required=True)
    tune.add_argument(
        "--task",
        choices=["regression", "classification"],
        required=True,
    )
    tune.add_argument("--spike-threshold", type=float)

    calibrate = commands.add_parser("calibrate")
    calibrate.add_argument("--root", type=Path, required=True)
    calibrate.add_argument("--output", type=Path, required=True)

    args = parser.parse_args()

    if args.command == "refresh":

        build_snapshot(
            args.historical,
            args.output,
            args.start_date,
            args.end_date,
            args.api_response,
        )

    elif args.command == "prepare":

        prepare_development(
            args.source,
            args.contract,
            args.output,
            args.train_start,
            args.train_end,
            args.validation_start,
            args.validation_end,
            args.test_start,
            args.test_end,
            args.source_sha256,
            args.contract_sha256,
        )

    elif args.command == "tune":

        run_tuning(
            args.root,
            args.task,
            args.spike_threshold,
        )

    else:

        run_calibration(args.root, args.output)


if __name__ == "__main__":
    main()
