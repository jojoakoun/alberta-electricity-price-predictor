"""Fetch and normalize AESO prices for research and operational refreshes."""

import os
from datetime import date, timedelta
from typing import Any

import pandas as pd
import requests
from dotenv import load_dotenv

from electricity_predictor.config import load_configuration
from electricity_predictor.contracts.columns import (
  API_COLUMNS,
)




def fetch_pool_price_report(start_date: str, end_date: str) -> dict[str, Any]:
  """Fetch an inclusive Alberta market-date range from the AESO API."""
  load_dotenv()

  configuration = load_configuration()
  base_url = os.getenv(
    "AESO_API_BASE_URL",
    configuration["api"]["aeso_base_url"],
  )
  subscription_key = os.getenv("AESO_API_SUBSCRIPTION_KEY")

  if not subscription_key:
    raise ValueError("Missing AESO_API_SUBSCRIPTION_KEY in local environment.")

  url = f"{base_url}{configuration['api']['aeso_pool_price_endpoint']}"
  try:
    start = date.fromisoformat(start_date)
    end = date.fromisoformat(end_date)
  except (TypeError, ValueError) as exc:
    raise ValueError("Dates must use YYYY-MM-DD format.") from exc

  if start.isoformat() != start_date or end.isoformat() != end_date:
    raise ValueError("Dates must use YYYY-MM-DD format.")

  if start > end:
    raise ValueError("Start date must not be after end date.")

  # Each request covers at most 30 inclusive market dates.
  reports = []
  current_start = start

  while current_start <= end:
    current_end = min(current_start + timedelta(days=29), end)

    response = requests.get(
      url,
      headers={"API-KEY": subscription_key},
      params={
        "startDate": current_start.isoformat(),
        "endDate": current_end.isoformat(),
      },
      timeout=30,
    )

    response.raise_for_status()
    reports.append(response.json())

    if current_end == end:
      break

    current_start = current_end + timedelta(days=1)

  # Preserve the response contract for a single request.
  if len(reports) == 1:
    return reports[0]

  records: list[dict[str, Any]] = []

  for index, report in enumerate(reports, start=1):
    payload = report.get("return") if isinstance(report, dict) else None

    batch_records = (
      payload.get("Pool Price Report")
      if isinstance(payload, dict)
      else None
    )

    if not isinstance(batch_records, list):
      raise ValueError(
        f"Invalid Pool Price Report in API batch {index}."
      )

    if not all(isinstance(record, dict) for record in batch_records):
      raise ValueError(
        f"Invalid price record in API batch {index}."
      )

    records.extend(batch_records)

  return {
    "return": {
      "Pool Price Report": records,
    }
  }


def normalize_pool_price_report(report: dict[str, Any]) -> pd.DataFrame:
  """Normalize AESO records into the shared hourly price schema.

  Recent actual prices may be null until AESO finalizes the source hour, but
  every row must include its forecast and both market timestamps.
  """
  records = report.get("return", {}).get("Pool Price Report", [])

  if not records:
    raise ValueError("AESO response does not contain pool price records.")

  data = pd.DataFrame(records)
  data = data.rename(columns=API_COLUMNS)
  data = data[list(API_COLUMNS.values())]

  data["datetime_universal_time"] = pd.to_datetime(
    data["datetime_universal_time"]
  )
  data["datetime_local_time"] = pd.to_datetime(
    data["datetime_local_time"]
  )
  data["actual_price"] = pd.to_numeric(data["actual_price"])
  data["forecast_price"] = pd.to_numeric(data["forecast_price"])

  data = data.sort_values(
    "datetime_universal_time"
  ).reset_index(drop=True)
  validate_pool_price_data(data)

  return data


def validate_pool_price_data(data: pd.DataFrame) -> None:
  """Validate normalized AESO timestamps and required forecast values."""
  required_columns = set(API_COLUMNS.values())
  missing_columns = required_columns - set(data.columns)

  if missing_columns:
    raise ValueError(f"Missing required API columns: {sorted(missing_columns)}")

  # Actual prices may remain null while an hour is being finalized. These
  # fields are required to preserve a usable forecast-only operational row.
  required_non_null_columns = [
    "datetime_universal_time",
    "datetime_local_time",
    "forecast_price",
  ]

  for column in required_non_null_columns:
    if data[column].isna().any():
      raise ValueError(f"API column contains missing values: {column}")

  if data["datetime_universal_time"].duplicated().any():
    raise ValueError("API data contains duplicate UTC timestamps.")

  if not data["datetime_universal_time"].is_monotonic_increasing:
    raise ValueError("API data must be sorted by datetime_universal_time.")


if __name__ == "__main__":
  report = fetch_pool_price_report(
    start_date="2026-06-01",
    end_date="2026-06-04",
  )
  data = normalize_pool_price_report(report)

  print(data.head())
  print(data.shape)
  print(data.columns.tolist())
