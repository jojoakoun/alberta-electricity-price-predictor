from unittest.mock import MagicMock, patch

import pandas as pd
import pytest

from electricity_predictor.data.aeso_api import (
  fetch_pool_price_report,
  normalize_pool_price_report,
)


def build_pool_price_report(records: list[dict]) -> dict:
  return {
    "return": {
      "Pool Price Report": records,
    }
  }


def test_fetch_pool_price_report_mocks_only_network_boundary(
  monkeypatch,
) -> None:
  monkeypatch.setenv(
    "AESO_API_SUBSCRIPTION_KEY",
    "test-key",
  )

  response = MagicMock()
  response.json.return_value = {"return": {}}

  with patch(
    "electricity_predictor.data.aeso_api.requests.get",
    return_value=response,
  ) as get:
    report = fetch_pool_price_report(
      start_date="2026-07-18",
      end_date="2026-07-20",
    )

  assert report == {"return": {}}
  response.raise_for_status.assert_called_once_with()

  request = get.call_args

  assert request.kwargs["params"] == {
    "startDate": "2026-07-18",
    "endDate": "2026-07-20",
  }
  assert request.kwargs["headers"] == {
    "API-KEY": "test-key",
  }
  assert request.kwargs["timeout"] == 30


def test_normalize_pool_price_report_returns_clean_columns() -> None:
  fake_report = build_pool_price_report([
    {
      "begin_datetime_utc": "2025-07-01 06:00",
      "begin_datetime_mpt": "2025-07-01 00:00",
      "pool_price": "29.06",
      "forecast_pool_price": "28.31",
      "rolling_30day_avg": "46.79",
    }
  ])

  data = normalize_pool_price_report(fake_report)

  assert data.columns.tolist() == [
    "datetime_universal_time",
    "datetime_local_time",
    "actual_price",
    "forecast_price",
  ]


def test_normalize_pool_price_report_converts_types() -> None:
  fake_report = build_pool_price_report([
    {
      "begin_datetime_utc": "2025-07-01 06:00",
      "begin_datetime_mpt": "2025-07-01 00:00",
      "pool_price": "29.06",
      "forecast_pool_price": "28.31",
      "rolling_30day_avg": "46.79",
    }
  ])

  data = normalize_pool_price_report(fake_report)

  assert pd.api.types.is_datetime64_any_dtype(data["datetime_universal_time"])
  assert pd.api.types.is_datetime64_any_dtype(data["datetime_local_time"])
  assert pd.api.types.is_numeric_dtype(data["actual_price"])
  assert pd.api.types.is_numeric_dtype(data["forecast_price"])


def test_normalize_pool_price_report_rejects_empty_records() -> None:
  fake_report = build_pool_price_report([])

  with pytest.raises(
    ValueError,
    match="does not contain pool price records",
  ):
    normalize_pool_price_report(fake_report)


def test_normalize_pool_price_report_accepts_forecast_only_future_row() -> None:
  fake_report = build_pool_price_report([
    {
      "begin_datetime_utc": "2026-07-21 01:00",
      "begin_datetime_mpt": "2026-07-20 19:00",
      "pool_price": None,
      "forecast_pool_price": "35.40",
    }
  ])

  data = normalize_pool_price_report(fake_report)

  assert pd.isna(data.iloc[0]["actual_price"])
  assert data.iloc[0]["forecast_price"] == 35.40


def test_fetch_pool_price_report_merges_exact_date_batches(monkeypatch):
  monkeypatch.setenv("AESO_API_SUBSCRIPTION_KEY", "test-key")

  first = MagicMock()
  first.json.return_value = build_pool_price_report([
    {"begin_datetime_utc": "2026-01-01 07:00"}
  ])

  second = MagicMock()
  second.json.return_value = build_pool_price_report([
    {"begin_datetime_utc": "2026-01-31 07:00"}
  ])

  with patch(
    "electricity_predictor.data.aeso_api.requests.get",
    side_effect=[first, second],
  ) as get:
    result = fetch_pool_price_report("2026-01-01", "2026-02-15")

  assert get.call_count == 2

  assert [call.kwargs["params"] for call in get.call_args_list] == [
    {"startDate": "2026-01-01", "endDate": "2026-01-30"},
    {"startDate": "2026-01-31", "endDate": "2026-02-15"},
  ]

  assert result == build_pool_price_report([
    {"begin_datetime_utc": "2026-01-01 07:00"},
    {"begin_datetime_utc": "2026-01-31 07:00"},
  ])

  first.raise_for_status.assert_called_once_with()
  second.raise_for_status.assert_called_once_with()


@pytest.mark.parametrize(
  "start,end",
  [
    ("2026-01-01", "2026-01-01"),
    ("2026-01-01", "2026-01-30"),
    ("2024-02-01", "2024-03-01"),
  ],
)
def test_fetch_pool_price_report_single_batch_boundaries(
  monkeypatch, start, end
):
  monkeypatch.setenv("AESO_API_SUBSCRIPTION_KEY", "test-key")

  response = MagicMock()
  response.json.return_value = build_pool_price_report([])

  with patch(
    "electricity_predictor.data.aeso_api.requests.get",
    return_value=response,
  ) as get:
    fetch_pool_price_report(start, end)

  get.assert_called_once()
  assert get.call_args.kwargs["params"] == {
    "startDate": start,
    "endDate": end,
  }


@pytest.mark.parametrize(
  "start,end,error",
  [
    ("2026-02-01", "2026-01-01", "Start date"),
    ("2026-02-30", "2026-03-01", "YYYY-MM-DD"),
    ("20260101", "2026-02-01", "YYYY-MM-DD"),
  ],
)
def test_fetch_pool_price_report_rejects_invalid_dates(
  monkeypatch, start, end, error
):
  monkeypatch.setenv("AESO_API_SUBSCRIPTION_KEY", "test-key")

  with patch(
    "electricity_predictor.data.aeso_api.requests.get"
  ) as get:
    with pytest.raises(ValueError, match=error):
      fetch_pool_price_report(start, end)

  get.assert_not_called()


def test_fetch_pool_price_report_rejects_malformed_batch(monkeypatch):
  monkeypatch.setenv("AESO_API_SUBSCRIPTION_KEY", "test-key")

  first = MagicMock()
  first.json.return_value = build_pool_price_report([{"price": 30}])

  second = MagicMock()
  second.json.return_value = {"return": {}}

  with patch(
    "electricity_predictor.data.aeso_api.requests.get",
    side_effect=[first, second],
  ):
    with pytest.raises(ValueError, match="batch 2"):
      fetch_pool_price_report("2026-01-01", "2026-02-15")


def test_fetch_pool_price_report_propagates_http_failure(monkeypatch):
  from requests import HTTPError

  monkeypatch.setenv("AESO_API_SUBSCRIPTION_KEY", "test-key")

  first = MagicMock()
  first.json.return_value = build_pool_price_report([])

  second = MagicMock()
  second.raise_for_status.side_effect = HTTPError("Request failed")

  with patch(
    "electricity_predictor.data.aeso_api.requests.get",
    side_effect=[first, second],
  ):
    with pytest.raises(HTTPError):
      fetch_pool_price_report("2026-01-01", "2026-02-15")
