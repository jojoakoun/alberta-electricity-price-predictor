"""Export verified historical evaluation results for the frontend."""

import argparse
import json
import math
from pathlib import Path

from electricity_predictor.modeling.lifecycle.research_integrity import (
    require,
    sha256,
)
from electricity_predictor.modeling.lifecycle.research_report import (
    load_report,
)


HORIZONS = (1, 3, 6, 12, 24)

MODELS = (
    "observed_persistence",
    "aeso_forecast_persistence",
    "champion",
    "challenger",
)

COUNT_FIELDS = (
    "true_positives",
    "false_positives",
    "false_negatives",
    "true_negatives",
)


def export_evaluation(
    output: Path,
    frozen: Path,
    destination: Path,
) -> None:
    """Export saved metrics without fitting or evaluating models."""

    previous = json.loads(destination.read_text())

    evaluation_path = output / "test_evaluation_manifest.json"
    frozen_path = frozen / "frozen_candidate_manifest.json"

    require(
        sha256(evaluation_path)
        == previous["evaluationManifestSha256"],
        "Historical evaluation fingerprint changed.",
    )

    evaluation = json.loads(evaluation_path.read_text())
    candidate = json.loads(frozen_path.read_text())

    require(
        sha256(frozen_path)
        == evaluation["frozen_candidate_sha256"]
        == previous["frozenManifestSha256"],
        "Frozen model manifest fingerprint changed.",
    )

    require(
        evaluation["evaluation_type"] == "retrospective"
        and evaluation["protected_test_used"] is True
        and evaluation["models_retrained"] is False
        and evaluation["automatic_promotion"] is False,
        "Unexpected historical evaluation policy.",
    )

    tables = load_report(output)

    result = {
        "evaluationType": evaluation["evaluation_type"],
        "testStart": evaluation["test_start"],
        "testEnd": evaluation["test_end"],
        "testRows": evaluation["test_rows"],
        "spikeThreshold": float(candidate["spike_threshold"]),
        "evaluationManifestSha256": sha256(evaluation_path),
        "frozenManifestSha256": sha256(frozen_path),
    }

    require(
        math.isfinite(result["spikeThreshold"]),
        "Invalid spike threshold.",
    )

    # Serialize missing metrics as JSON null, never as invented zeros.
    for task in ("regression", "classification"):
        frame = tables[task].rename(
            columns={"horizon_hours": "horizon"}
        )

        rows = json.loads(
            frame.to_json(
                orient="records",
                double_precision=15,
            )
        )

        expected = {
            (horizon, model)
            for horizon in HORIZONS
            for model in MODELS
        }

        actual = {
            (row["horizon"], row["model"])
            for row in rows
        }

        require(
            actual == expected and len(rows) == len(expected),
            f"Incomplete {task} evidence.",
        )

        if task == "classification":
            for row in rows:
                if row["model"] not in ("champion", "challenger"):
                    continue

                counts = [row[key] for key in COUNT_FIELDS]

                require(
                    all(
                        value is not None
                        and value >= 0
                        and int(value) == value
                        for value in counts
                    ),
                    "Invalid confusion matrix.",
                )

                require(
                    sum(counts) == result["testRows"],
                    "Confusion matrix does not match test size.",
                )

                threshold = row["decision_threshold"]

                require(
                    threshold is not None
                    and 0 <= threshold <= 1,
                    "Invalid decision threshold.",
                )

        result[task] = rows

    temporary = destination.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(
            result,
            indent=2,
            allow_nan=False,
        ) + "\n"
    )

    temporary.replace(destination)

    print("REGRESSION_ROWS=20")
    print("CLASSIFICATION_ROWS=20")
    print("CONFUSION_MATRICES=10")
    print("HISTORICAL_THRESHOLDS_VERIFIED=YES")
    print("HISTORICAL_EXPORT=PASS")


def main() -> None:
    """Run the read-only historical evidence export."""

    parser = argparse.ArgumentParser(description=__doc__)

    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--frozen", type=Path, required=True)
    parser.add_argument("--destination", type=Path, required=True)

    args = parser.parse_args()

    export_evaluation(
        args.output,
        args.frozen,
        args.destination,
    )


if __name__ == "__main__":
    main()
