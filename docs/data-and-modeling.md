# Data and Machine Learning

## Data Source

WattWise uses Alberta Electric System Operator market information,
including hourly pool prices, forecast prices and electricity load.

Inputs are prepared according to the selected feature contract.

## Forecast Tasks

Regression estimates prices for five horizons.

Classification estimates the probability that a future price exceeds
the spike threshold.

Supported horizons: 1, 3, 6, 12 and 24 hours.

## Temporal Evaluation

The frozen research profile defines chronological training,
validation and protected test periods.

| Dataset | Purpose |
| --- | --- |
| Training | Fit model parameters |
| Validation | Select configurations and decision thresholds |
| Protected test | Evaluate previously frozen models |

The historical protected evaluation contains 2,473 observations.

Exact dates are defined in configs/research/wattwise-v2.mk.

Protected test data must not be reused for iterative tuning.

The research dataset may differ from the active operational model dataset.

## Baselines

- Observed persistence: the observed price 24 hours earlier.
- AESO forecast persistence: the available source-hour AESO forecast.

The historical champion and challenger are compared against these
reference methods.

Classification baseline scores are ranking references, not calibrated
probabilities.

## Regression Metrics

- MAE: mean absolute error.
- RMSE: emphasizes larger prediction errors.
- Bias: mean signed prediction error.

## Classification Metrics

- Precision: proportion of predicted spikes that actually occurred.
- Recall: proportion of actual spikes detected.
- F1: harmonic mean of precision and recall.
- Average Precision: positive-class ranking performance.
- Brier Score: mean squared probability error.

Accuracy alone is insufficient for rare-event classification.

## Thresholds

The spike threshold defines the price above which an event is a spike.

The decision threshold defines the predicted probability required
for a spike alert.

Threshold selection uses validation evidence, not repeated test tuning.

## Confusion Matrix

| Actual / Predicted | Normal | Spike |
| --- | --- | --- |
| Normal | True negative | False positive |
| Spike | False negative | True positive |

False positives are false alarms.

False negatives are missed price spikes.

Undefined metrics are not replaced with invented values.

## Calibration

Probability calibration improves agreement between estimated
probabilities and observed event frequencies.

A better Brier Score does not guarantee better ranking or spike detection.

## Historical and Live Evaluation

The historical evaluation is retrospective.

Historical AESO forecast issuance-time availability was not independently
verified. The experiment is not a fully prospective validation.

Live monitoring compares actual recorded forecasts with finalized prices
after the target time.

Historical results are not automatically attributed to current models.

## Reproducibility

With the original saved research artifacts:

    make report
    make export-report

The export verifies artifact fingerprints and confusion matrix counts.

It does not retrain models or rerun the protected historical evaluation.

## Limitations

Rare spikes and longer-horizon forecasts remain challenging.

Candidate promotion requires reviewed evidence.

No single metric proves that a model should be promoted.
