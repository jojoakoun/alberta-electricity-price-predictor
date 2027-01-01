"""Read completed research results without evaluating or fitting models."""

from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd

from electricity_predictor.modeling.lifecycle.candidate_run import (
    read_json_file,
)
from electricity_predictor.modeling.lifecycle.manifest import (
    calculate_dataset_sha256,
)


def load_report(output: Path) -> dict[str, pd.DataFrame]:
    """Verify completed evaluation artifacts before displaying results."""
    manifest = read_json_file(
        output / "test_evaluation_manifest.json"
    )

    if manifest.get("protected_test_used") is not True:
        raise ValueError("No completed protected evaluation.")

    for name, expected_hash in manifest["artifacts"].items():

        path = output / name

        if calculate_dataset_sha256(path) != expected_hash:
            raise ValueError(f"Report fingerprint mismatch: {name}")

    tables = {}

    filenames = {
        "regression": "regression_test_metrics.csv",
        "classification": "classification_test_metrics.csv",
        "shadow_review": "shadow_review_decisions.csv",
    }

    for name, filename in filenames.items():

        if filename not in manifest["artifacts"]:
            raise ValueError(f"Missing report artifact: {filename}")

        tables[name] = pd.read_csv(output / filename)

    return tables


def main() -> None:
    """Display existing evaluation tables without rerunning the test."""
    parser = argparse.ArgumentParser(description=__doc__)

    parser.add_argument("--output", type=Path, required=True)

    args = parser.parse_args()

    for name, table in load_report(args.output).items():

        print(f"\n=== {name.upper()} ===")
        print(table.round(6).to_string(index=False))

    print("\nPROTECTED_TEST_REEXECUTED=NO")
    print("MODELS_MODIFIED=NO")


if __name__ == "__main__":
    main()
