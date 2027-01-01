"""Verify the forecast ledger payload independently of the operational DB."""

import json
from datetime import datetime, timezone
from unittest.mock import MagicMock

from electricity_predictor.worker.forecast_observations import record_first_issues


def test_first_issue_records_provenance_and_never_updates() -> None:
  cursor = MagicMock()
  source = datetime(2026, 12, 30, 12, tzinfo=timezone.utc)
  row = {
    "horizon_hours": 3,
    "predicted_price": 45.2,
    "spike_probability": 0.2,
    "is_spike": False,
    "spike_threshold": 170,
    "decision_threshold": 0.6,
    "regression_model_version": "reg-v1",
    "classification_model_version": "cls-v2",
    "regression_model": "ridge",
    "classification_model": "logistic",
    "regression_kind": "model",
    "classification_kind": "model_probability",
    "monitoring_features": {"forecast_price": 42.0, "actual_price_lag_24h": 40.0},
  }

  record_first_issues(cursor, source, [row])
  sql, params = cursor.execute.call_args.args
  assert "statement_timestamp()" in sql
  assert "DO NOTHING" in sql
  assert "DO UPDATE" not in sql
  assert params[0] == source
  record = json.loads(params[1])[0]
  assert record["regression_version"] == "reg-v1"
  assert record["classification_version"] == "cls-v2"
  assert record["forecast_input_price"] == 42.0
  assert record["actual_lag_24h"] == 40.0
  assert record["spike_prediction"] is False
