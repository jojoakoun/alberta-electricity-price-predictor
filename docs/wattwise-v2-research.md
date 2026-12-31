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

## Research workflow orchestration

The `modeling.lifecycle.research_workflow` module exposes:

- `refresh`: create separate AESO historical snapshots.
- `prepare`: materialize frozen development datasets.
- `tune`: reuse existing chronological model-selection functions.
- `calibrate`: invoke the permanent probability calibration module.

Run the CLI help:

    python -m electricity_predictor.modeling.lifecycle.research_workflow --help

Existing datasets must never be overwritten. Each experiment uses
a new output directory.

The research workflow preserves finalized historical actual prices,
uses the latest available non-null AESO forecast revisions, and records
source and output fingerprints.

Phase 2 integration replays the frozen development datasets.
Full tuning replay and production lifecycle integration remain separate
validation requirements.

Protected test evaluation is not performed by this module.

## Protected test evaluation

The permanent protected test evaluator compares previously frozen
champion and challenger artifacts without fitting any model.

It verifies artifact fingerprints, feature compatibility, chronological
boundaries, and target alignment before reporting test metrics.

The frozen shadow-review policy is applied without automatic promotion.

Retrospective predictions are retained outside Git for future residual,
target distribution, and model performance monitoring.

The reported test outcomes remain retrospective because historical
forecast issue-time availability has not been independently verified.

The test must not be reused for iterative hyperparameter selection.
Any future candidate changes require new prospective validation.

## Makefile research interface

Use `make research-help` to inspect the versioned research commands.

Research configuration is isolated in `configs/research/wattwise-v2.mk`.
Future evaluation periods require a new research profile.

Use `make research-verify` to run research unit tests without fitting
models or evaluating protected data.

Use `make research-report` to read verified existing test outcomes.

The current champion remains active because no challenger satisfied
all frozen shadow-review criteria.

Do not use the protected test for repeated tuning.

The existing reset command can delete research snapshots. Preserve
research artifacts before performing destructive maintenance.

Candidate freezing and automatic research lifecycle wiring still
require integration.
