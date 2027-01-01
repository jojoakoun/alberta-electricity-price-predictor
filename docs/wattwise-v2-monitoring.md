# WattWise operational monitoring

## Purpose

The existing worker continues refreshing AESO prices, generating predictions
and applying the recommendation policy. An additive migration introduces
`forecast_observations`: the first eligible forecast per source market hour
and horizon, with database issuance time, target, exact model lineage and
the two monitored inputs. Existing predictions remain the current display
contract. No retrospective values are inserted into the new table.

## Commands

- `make monitoring-verify PYTHON=.venv/bin/python`: worker, serving and
  server regression tests. No protected research test rerun.
- `make monitor`: read the local API `/api/v1/forecast-reliability`.
  Override `MONITORING_API_URL` if using a different local port.
- Existing `make lifecycle-status`, `make lifecycle-run` and manual promotion
  remain separate; monitoring never changes active models.

Apply the additive database migration to a verified local test database
before running the updated worker. Production migration must precede worker
rollout. Do not run the migration against production during development.

## Interpretation

The report uses the first prospective observations only. Finalized actual
prices are joined by target timestamp; missing outcomes never become zero.
A forecast produced too late or where the outcome is already recorded is
not eligible. Metrics use issuance-based 7/30/90-day windows and are grouped
by model identity, version and (classification) decision/price thresholds.
Rule-based risk decisions have no Brier score.

The current and preceding 30-day windows are compared using reference
quantile PSI for two input values and finalized market prices. Feature
distributions count each recorded source hour once. PSI describes a shift;
it is not a proof of concept drift. Performance comparisons stay within
one model lineage. Minimum support is 168 outcomes or input observations;
classification also requires 20 positive and 20 negative outcomes before
a comparison is marked sufficient. These are preliminary operational
reporting criteria, not validated promotion or alert thresholds. A new
deployment will initially have insufficient prospective evidence.

There is no automatic promotion, retraining trigger, or claim of concept
drift. Existing manual promotion policy is unchanged. Retain the ledger
independently of display retries and avoid dropping the table in rollback
unless explicitly authorized to discard its history.
