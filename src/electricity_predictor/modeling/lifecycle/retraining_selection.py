"""Revalidate active model configurations without repeating hyperparameter search."""

import hashlib
import json
import os
import sys
from pathlib import Path
from time import monotonic

import numpy as np
import pandas as pd
import sklearn
import scipy
import joblib
from joblib import Parallel, delayed, parallel_config
from threadpoolctl import threadpool_limits

from electricity_predictor.features.live_feature_contract import (
  SELECTED_LIVE_FEATURE_COLUMNS,
)
from electricity_predictor.modeling.live_contract import (
  classification_validation as classification,
  regression_validation as regression,
)
from electricity_predictor.modeling.live_contract.train_live_candidate_models import (
  load_selected_results,
  parse_classification_parameters,
)

REGRESSION_PARAMETERS = (
  "learning_rate", "max_iter", "max_leaf_nodes", "min_samples_leaf",
  "l2_regularization",
)


def load_champion_configurations(champion: dict) -> tuple[pd.DataFrame, pd.DataFrame]:
  """Reject incomplete or incompatible active configurations before fitting."""
  if champion.get("status") != "active_models_available":
    raise ValueError("Fast retraining requires active models. Run the initial rebuild first.")

  shared_columns = {"contract", "horizon_hours", "feature_columns", "model_name"}
  regression_rows = load_selected_results(
    Path(champion["regression_metadata_path"]), "Active regression",
    shared_columns | set(REGRESSION_PARAMETERS),
  )
  classification_rows = load_selected_results(
    Path(champion["classification_metadata_path"]), "Active classification",
    shared_columns | {"model_family", "model_parameters", "spike_threshold"},
  )
  expected = "|".join(SELECTED_LIVE_FEATURE_COLUMNS)
  for rows in (regression_rows, classification_rows):
    if not rows["feature_columns"].eq(expected).all():
      raise ValueError("Active model feature order does not match the live contract.")
  if not regression_rows["model_name"].eq("hist_gradient_boosting_regressor_tuned").all():
    raise ValueError("Unsupported active regression model. Use full research instead.")
  for row in regression_rows.to_dict("records"):
    params = {key: row[key] for key in REGRESSION_PARAMETERS}
    if params not in regression.HIST_GRADIENT_BOOSTING_CONFIGS:
      raise ValueError("Active regressor is outside the supported search space.")
  for row in classification_rows.to_dict("records"):
    params = parse_classification_parameters(row["model_parameters"])
    if params.get("model_family") != row["model_family"] or params.get("model_name") != row["model_name"]:
      raise ValueError("Active classification parameters disagree with metadata.")
    if params not in classification.build_candidate_configurations():
      raise ValueError("Active classifier is outside the supported search space.")
  thresholds = pd.to_numeric(classification_rows["spike_threshold"], errors="raise")
  if not np.isfinite(thresholds).all() or thresholds.nunique() != 1:
    raise ValueError("Active classifiers must share one finite spike definition.")
  return regression_rows, classification_rows


def validate_champion_test_boundary(champion: dict, test_start: pd.Timestamp) -> None:
  """Reject a comparison if active training targets overlap the new test period."""
  for task in ("regression", "classification"):
    metadata = pd.read_csv(Path(champion[f"{task}_metadata_path"]))
    end = pd.to_datetime(metadata["training_end_utc"], utc=True, errors="raise")
    horizons = pd.to_timedelta(metadata["horizon_hours"], unit="h")
    if end.isna().any() or (end + horizons >= test_start).any():
      raise ValueError(f"Active {task} training targets overlap the lifecycle test.")


def revalidate_regression(row: dict, train: pd.DataFrame, validation: pd.DataFrame) -> dict:
  """Fit just the selected configuration and calculate fresh validation errors."""
  horizon = int(row["horizon_hours"])
  target = f"actual_price_target_{horizon}h"
  params = {key: row[key] for key in REGRESSION_PARAMETERS}
  model = regression.build_regression_model(params)
  model.fit(train[SELECTED_LIVE_FEATURE_COLUMNS], train[target])
  prediction = model.predict(validation[SELECTED_LIVE_FEATURE_COLUMNS])
  return {
    "contract": row["contract"], "horizon_hours": horizon, **params,
    "validation_mae": regression.mean_absolute_error_value(validation[target], prediction),
    "validation_rmse": regression.root_mean_squared_error_value(validation[target], prediction),
  }


def revalidate_classification(
  row: dict, train: pd.DataFrame, validation: pd.DataFrame, spike_threshold: float,
) -> dict:
  """Fit one active classifier family and select its threshold on validation only."""
  horizon = int(row["horizon_hours"])
  target = f"is_spike_target_{horizon}h"
  if train[target].nunique() != 2 or validation[target].nunique() != 2:
    raise ValueError(f"Both classes are required in train and validation for {horizon}h.")
  params = parse_classification_parameters(row["model_parameters"])
  model = classification.fit_classifier(params, train, target)
  probability = model.predict_proba(validation[SELECTED_LIVE_FEATURE_COLUMNS])[:, 1]
  scores, threshold = classification.evaluate_at_best_f1_threshold(
    target=validation[target], probability=probability,
  )
  return {
    "contract": row["contract"], "horizon_hours": horizon,
    "model_family": row["model_family"], "model_name": row["model_name"],
    "model_parameters": json.dumps(params, sort_keys=True),
    "spike_threshold": spike_threshold, "decision_threshold": threshold,
    "validation_f1": scores["f1"], "validation_pr_auc": scores["pr_auc"],
  }


def _cache_key(train: pd.DataFrame, validation: pd.DataFrame, champion: dict) -> str:
  """Fingerprint the exact development data, selected parameters and implementation."""
  digest = hashlib.sha256()
  for frame in (train, validation):
    digest.update(str(tuple(zip(frame.columns, map(str, frame.dtypes)))).encode())
    digest.update(pd.util.hash_pandas_object(frame, index=True).to_numpy().tobytes())
  for task in ("regression", "classification"):
    digest.update(Path(champion[f"{task}_metadata_path"]).read_bytes())
  source_root = Path(__file__).resolve().parents[2]
  for path in sorted(source_root.rglob("*.py")):
    digest.update(str(path.relative_to(source_root)).encode())
    digest.update(path.read_bytes())
  digest.update(f"{sys.version}|{np.__version__}|{pd.__version__}|{sklearn.__version__}|{scipy.__version__}|{joblib.__version__}".encode())
  return digest.hexdigest()


def _run_horizon(task: str, row: dict, train: pd.DataFrame,
                 validation: pd.DataFrame, spike_threshold: float, cache: Path) -> dict:
  """Limit nested native threads and report the completion of each fit."""
  started = monotonic()
  horizon = row["horizon_hours"]
  cached = cache / f"{task}_{horizon}h.json"
  if cached.is_file():
    result = json.loads(cached.read_text(encoding="utf-8"))
    if result["horizon_hours"] != horizon or result["contract"] != row["contract"]:
      raise ValueError(f"Invalid validation cache: {cached}")
    print(f"[retrain] {task} {horizon}h exact cache hit", flush=True)
    return result
  print(f"[retrain] {task} {horizon}h started", flush=True)
  with threadpool_limits(limits=1):
    if task == "regression":
      result = revalidate_regression(row, train, validation)
    else:
      result = revalidate_classification(row, train, validation, spike_threshold)
  temporary = cached.with_suffix(".tmp")
  temporary.write_text(json.dumps(result, allow_nan=False), encoding="utf-8")
  temporary.replace(cached)
  print(f"[retrain] {task} {horizon}h completed in {monotonic() - started:.1f}s", flush=True)
  return result


def revalidate_champion_configurations(
  champion: dict, train: pd.DataFrame, validation: pd.DataFrame,
  output_directory: Path, workers: int = 2,
) -> tuple[Path, Path]:
  """Revalidate ten fixed configurations on the frozen development splits."""
  if type(workers) is not int or not 1 <= workers <= min(5, os.cpu_count() or 1):
    raise ValueError("Workers must be between 1 and min(5, available CPUs).")
  regression_rows, classification_rows = load_champion_configurations(champion)
  # Keep the event definition identical for both champion and candidate.
  # Only the probability cutoff is selected again on fresh validation.
  spike_threshold = float(classification_rows["spike_threshold"].iloc[0])
  classified_train = classification.add_spike_targets(train, spike_threshold)
  classified_validation = classification.add_spike_targets(validation, spike_threshold)
  cache = output_directory / "cache" / _cache_key(train, validation, champion)
  cache.mkdir(parents=True, exist_ok=True)
  print(f"[retrain] 10 validation fits, limited to {workers} workers; no hyperparameter search", flush=True)
  with parallel_config(backend="loky", inner_max_num_threads=1):
    results = Parallel(n_jobs=workers)(
      delayed(_run_horizon)(task, row, task_train, task_validation, spike_threshold, cache)
      for task, rows, task_train, task_validation in (
        ("regression", regression_rows, train, validation),
        ("classification", classification_rows, classified_train, classified_validation),
      )
      for row in rows.to_dict("records")
    )
  output_directory.mkdir(parents=True, exist_ok=True)
  paths = []
  for name, rows in (("regression", results[:5]), ("classification", results[5:])):
    path = output_directory / f"{name}_revalidation.csv"
    temporary = path.with_suffix(".tmp")
    pd.DataFrame(rows).to_csv(temporary, index=False)
    temporary.replace(path)
    paths.append(path)
  return paths[0], paths[1]
