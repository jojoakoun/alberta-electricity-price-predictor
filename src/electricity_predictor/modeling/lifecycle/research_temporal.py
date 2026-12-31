"""Shared chronological validation for research workflows."""

import pandas as pd

from electricity_predictor.contracts.columns import (
    DATETIME_COLUMN as TIME_COLUMN,
    SUPPORTED_FORECAST_HORIZONS_HOURS as HORIZONS,
)
from electricity_predictor.modeling.lifecycle.research_integrity import require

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
