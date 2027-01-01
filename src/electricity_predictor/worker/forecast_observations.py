"""Preserve the first eligible operational forecast without rewriting history."""

import json
from datetime import datetime


def record_first_issues(cursor, source_time: datetime, decisions: list[dict]) -> None:
  """Insert prospective forecasts within the existing prediction transaction.

  Database time, not the market source hour, establishes when a prediction was
  recorded. Retries never replace an observation. Old forecasts are not inferred.
  """
  records = [
    {
      "horizon_hours": int(decision["horizon_hours"]),
      "predicted_price": float(decision["predicted_price"]),
      "spike_probability": float(decision["spike_probability"]),
      "spike_prediction": bool(decision["is_spike"]),
      "spike_threshold": decision.get("spike_threshold"),
      "decision_threshold": decision.get("decision_threshold"),
      "regression_version": decision.get("regression_model_version"),
      "classification_version": decision.get("classification_model_version"),
      "regression_model": decision.get("regression_model"),
      "classification_model": decision.get("classification_model"),
      "regression_kind": decision.get("regression_kind"),
      "classification_kind": decision.get("classification_kind"),
      "forecast_input_price": decision.get("monitoring_features", {}).get("forecast_price"),
      "actual_lag_24h": decision.get("monitoring_features", {}).get("actual_price_lag_24h"),
    }
    for decision in decisions
  ]
  cursor.execute(
    """
    WITH stamp AS (
      SELECT %s::timestamptz AS source_time, statement_timestamp() AS issued_at
    ), candidates AS (
      SELECT stamp.*, item.*,
        source_time + horizon_hours * interval '1 hour' AS target_time
      FROM stamp
      CROSS JOIN jsonb_to_recordset(%s::jsonb) AS item(
        horizon_hours integer, predicted_price double precision,
        spike_probability double precision, spike_prediction boolean,
        spike_threshold double precision, decision_threshold double precision,
        regression_version text, classification_version text,
        regression_model text, classification_model text,
        regression_kind text, classification_kind text,
        forecast_input_price double precision, actual_lag_24h double precision
      )
    )
    INSERT INTO forecast_observations (
      source_time_utc, issued_at, target_time_utc, horizon_hours,
      predicted_price, spike_probability, spike_prediction,
      spike_threshold, decision_threshold, regression_version,
      classification_version, regression_model, classification_model,
      regression_kind, classification_kind, forecast_input_price, actual_lag_24h
    )
    SELECT source_time, issued_at, target_time, horizon_hours,
      predicted_price, spike_probability, spike_prediction,
      spike_threshold, decision_threshold, regression_version,
      classification_version, regression_model, classification_model,
      regression_kind, classification_kind, forecast_input_price, actual_lag_24h
    FROM candidates
    WHERE source_time <= issued_at AND issued_at < target_time
      AND NOT EXISTS (
        SELECT 1 FROM hourly_prices
        WHERE datetime_utc = target_time AND actual_price IS NOT NULL
      )
    ON CONFLICT (source_time_utc, horizon_hours) DO NOTHING;
    """,
    (source_time, json.dumps(records, allow_nan=False)),
  )
