"""Offline checks for fixed-configuration operational retraining."""

import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np
import pandas as pd

from electricity_predictor.features.feature_columns import SUPPORTED_FORECAST_HORIZONS_HOURS
from electricity_predictor.features.live_feature_contract import (
  SELECTED_LIVE_FEATURE_COLUMNS, SELECTED_LIVE_FEATURE_CONTRACT,
)
from electricity_predictor.modeling.lifecycle import retraining_selection as selection


def make_development_frame(rows: int, seed: int) -> pd.DataFrame:
  """Create an artificial market with sufficient examples of both classes."""
  rng = np.random.default_rng(seed)
  prices = rng.uniform(10, 30, size=rows)
  prices[::7] = 250
  frame = pd.DataFrame({
    name: rng.normal(size=rows) for name in SELECTED_LIVE_FEATURE_COLUMNS
  })
  frame["actual_price"] = prices
  for horizon in SUPPORTED_FORECAST_HORIZONS_HOURS:
    frame[f"actual_price_target_{horizon}h"] = np.roll(prices, -horizon)
  return frame


def write_champion(directory: Path) -> dict:
  """Write the same configuration schema emitted by live training."""
  regression, classification = [], []
  config = selection.regression.HIST_GRADIENT_BOOSTING_CONFIGS[0]
  candidate = selection.classification.build_candidate_configurations()[0]
  for horizon in SUPPORTED_FORECAST_HORIZONS_HOURS:
    shared = {
      "contract": SELECTED_LIVE_FEATURE_CONTRACT,
      "horizon_hours": horizon,
      "feature_columns": "|".join(SELECTED_LIVE_FEATURE_COLUMNS),
      "training_end_utc": "2025-12-01T00:00:00Z",
    }
    regression.append({
      **shared, **config, "model_name": "hist_gradient_boosting_regressor_tuned",
      "validation_mae": -999,
    })
    classification.append({
      **shared, "model_name": candidate["model_name"],
      "model_family": candidate["model_family"],
      "model_parameters": json.dumps(candidate),
      "validation_f1": -999, "decision_threshold": -999, "spike_threshold": 60.0,
    })
  champion = {"status": "active_models_available"}
  for task, rows in (("regression", regression), ("classification", classification)):
    path = directory / f"{task}.csv"
    pd.DataFrame(rows).to_csv(path, index=False)
    champion[f"{task}_metadata_path"] = str(path)
  return champion


class RetrainingSelectionTests(unittest.TestCase):
  def test_active_champion_is_required(self):
    with self.assertRaisesRegex(ValueError, "requires active models"):
      selection.load_champion_configurations({"status": "no_active_models"})

  def test_incompatible_features_are_rejected(self):
    with tempfile.TemporaryDirectory() as root:
      champion = write_champion(Path(root))
      path = Path(champion["regression_metadata_path"])
      rows = pd.read_csv(path)
      rows["feature_columns"] = "unsupported"
      rows.to_csv(path, index=False)
      with self.assertRaisesRegex(ValueError, "feature order"):
        selection.load_champion_configurations(champion)

  def test_champion_target_overlap_is_rejected(self):
    with tempfile.TemporaryDirectory() as root:
      champion = write_champion(Path(root))
      selection.validate_champion_test_boundary(champion, pd.Timestamp("2025-12-03", tz="UTC"))
      with self.assertRaisesRegex(ValueError, "overlap"):
        selection.validate_champion_test_boundary(champion, pd.Timestamp("2025-12-01", tz="UTC"))

  def test_changed_frame_invalidates_cache(self):
    with tempfile.TemporaryDirectory() as root:
      champion = write_champion(Path(root))
      train = make_development_frame(200, 1)
      validation = make_development_frame(100, 2)
      original = selection._cache_key(train, validation, champion)
      validation.loc[0, "actual_price"] += 1
      self.assertNotEqual(original, selection._cache_key(train, validation, champion))

  def test_parallel_matches_serial(self):
    if (selection.os.cpu_count() or 1) < 2:
      self.skipTest("Two CPUs are required")
    with tempfile.TemporaryDirectory() as root:
      directory = Path(root)
      champion = write_champion(directory)
      train = make_development_frame(280, 4)
      validation = make_development_frame(140, 5)
      serial = selection.revalidate_champion_configurations(
        champion, train, validation, directory / "serial", workers=1,
      )
      parallel = selection.revalidate_champion_configurations(
        champion, train, validation, directory / "parallel", workers=2,
      )
      for left, right in zip(serial, parallel):
        pd.testing.assert_frame_equal(pd.read_csv(left), pd.read_csv(right))

  def test_revalidation_fits_ten_models_and_reuses_exact_cache(self):
    with tempfile.TemporaryDirectory() as root:
      directory = Path(root)
      champion = write_champion(directory)
      train = make_development_frame(280, 1)
      validation = make_development_frame(140, 2)
      output = directory / "revalidation"
      with patch.object(selection.regression, "tune_horizon", side_effect=AssertionError("no tuning")), \
           patch.object(selection.classification, "tune_horizon", side_effect=AssertionError("no tuning")):
        paths = selection.revalidate_champion_configurations(
          champion, train, validation, output, workers=1,
        )
      regression, classification = map(pd.read_csv, paths)
      self.assertEqual(regression["horizon_hours"].tolist(), list(SUPPORTED_FORECAST_HORIZONS_HOURS))
      self.assertEqual(classification["horizon_hours"].tolist(), list(SUPPORTED_FORECAST_HORIZONS_HOURS))
      self.assertTrue(regression["validation_mae"].ge(0).all())
      self.assertTrue(classification["decision_threshold"].between(0, 1).all())
      self.assertTrue(classification["validation_f1"].between(0, 1).all())
      self.assertTrue(classification["spike_threshold"].eq(60.0).all())
      raw = [path.read_bytes() for path in paths]
      with patch.object(selection, "revalidate_regression", side_effect=AssertionError("unexpected refit")), \
           patch.object(selection, "revalidate_classification", side_effect=AssertionError("unexpected refit")):
        replay = selection.revalidate_champion_configurations(
          champion, train, validation, output, workers=1,
        )
      self.assertEqual(raw, [path.read_bytes() for path in replay])


if __name__ == "__main__":
  unittest.main()
