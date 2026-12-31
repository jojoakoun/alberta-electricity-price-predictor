# WattWise V2 — Research Integration

## Development branch

`improvement/wattwise-v2`

The existing production branch remains unchanged.

## Probability calibration

The lifecycle calibration module supports:

- Chronological calibration and threshold-selection periods.
- A 24-hour temporal purge.
- Minimum binary class support.
- Sigmoid calibration of frozen classifiers.
- Brier score and average precision selection guards.
- F1-based operational threshold selection.
- SHA-256 verification of development datasets and model selections.
- Serialized artifact round-trip verification.

The protected test dataset is excluded from calibration.

Run the module:

    python -m electricity_predictor.modeling.lifecycle.probability_calibration \
      --root PATH_TO_ML_EVALUATION \
      --output NEW_OUTPUT_DIRECTORY

The output directory must not already exist.

Generated datasets and model artifacts are excluded from Git.

The current research uses retrospective AESO data. Historical
forecast availability and revisions limit claims about true
point-in-time operational forecasting performance.

## Integration status

- AESO date-range ingestion: implemented.
- Advanced market EDA: implemented.
- Probability calibration: implemented.
- Research snapshot orchestration: pending versioned integration.
- Unified Champion–Challenger test evaluation: pending.
- Drift monitoring: pending.
- Production lifecycle wiring: pending.
- Production deployment: unchanged.
