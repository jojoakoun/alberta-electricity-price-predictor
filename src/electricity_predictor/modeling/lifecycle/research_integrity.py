"""Shared integrity checks for isolated research workflows."""

from pathlib import Path

from electricity_predictor.modeling.lifecycle.manifest import (
  calculate_dataset_sha256,
)


def require(condition: bool, message: str) -> None:
    """Enforce an experimental integrity requirement."""
    if not condition:
        raise ValueError(message)


def sha256(path: Path) -> str:
  """Calculate a file fingerprint using the lifecycle implementation."""
  return calculate_dataset_sha256(path)
