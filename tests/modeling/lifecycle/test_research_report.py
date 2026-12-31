import json

import pytest

from electricity_predictor.modeling.lifecycle.manifest import (
    calculate_dataset_sha256,
)
from electricity_predictor.modeling.lifecycle.research_report import (
    load_report,
)


def create_report(root):
    """Create minimal isolated report fixtures."""
    artifacts = {}

    for name in (
        "regression_test_metrics.csv",
        "classification_test_metrics.csv",
        "shadow_review_decisions.csv",
    ):
        path = root / name
        path.write_text("horizon_hours,metric\n1,0.5\n")
        artifacts[name] = calculate_dataset_sha256(path)

    (root / "test_evaluation_manifest.json").write_text(
        json.dumps({
            "protected_test_used": True,
            "artifacts": artifacts,
        })
    )


def test_load_verified_report(tmp_path):
    create_report(tmp_path)

    report = load_report(tmp_path)

    assert set(report) == {
        "regression", "classification", "shadow_review"
    }


def test_modified_report_rejected(tmp_path):
    create_report(tmp_path)

    path = tmp_path / "regression_test_metrics.csv"
    path.write_text("horizon_hours,metric\n1,999\n")

    with pytest.raises(ValueError, match="fingerprint mismatch"):
        load_report(tmp_path)
