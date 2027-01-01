import { failContract, requireTimestamp } from "./contract-validators";

export const RELIABILITY_WINDOWS = [7, 30, 90];
export const RELIABILITY_HORIZONS = [1, 3, 6, 12, 24];

function check(condition, field) {
  if (!condition) failContract("Reliability", field, "is invalid");
}

const count = (value) => Number.isInteger(value) && value >= 0;
const text = (value) => typeof value === "string" && value.trim().length > 0;
const metric = (value) => value === null || Number.isFinite(value);
const probability = (value) => value === null ||
  (Number.isFinite(value) && value >= 0 && value <= 1);

function validateGroup(group, task, outcomes) {
  check(group && text(group.model) && text(group.version), "model lineage");
  check(count(group.count) && group.count <= outcomes &&
    count(group.pending) && typeof group.sufficient === "boolean", "model evidence");
  if (task === "regression") {
    check(["model", "rule_reference"].includes(group.kind), "regression kind");
    check(["mae", "rmse", "bias"].every((key) => metric(group[key])), "regression metrics");
  } else {
    check(["model_probability", "rule_reference"].includes(group.kind), "classification kind");
    check(count(group.events) && group.events <= group.count, "spike events");
    check(["precision", "recall", "f1", "brier"].every((key) => probability(group[key])),
      "classification metrics");
    check(metric(group.spikeThreshold) && probability(group.decisionThreshold), "thresholds");
  }
}

function validateShift(shift) {
  check(shift && count(shift.currentCount) && count(shift.referenceCount) &&
    metric(shift.psi) && typeof shift.sufficient === "boolean" &&
    (!shift.sufficient || Number.isFinite(shift.psi)), "distribution evidence");
}

/** Validate displayed aggregates before using them as real monitoring evidence. */
export function validateReliabilityResponse(data) {
  check(data && typeof data === "object", "response");
  requireTimestamp(data.asOf, "Reliability", "asOf");
  check(["observations_available", "awaiting_observations"].includes(data.status), "status");
  check(count(data.recordedForecasts) && count(data.minimumOutcomes) &&
    data.minimumOutcomes > 0 && count(data.minimumEvents) && data.minimumEvents > 0, "support counts");
  check(Array.isArray(data.windows) && data.windows.length === RELIABILITY_WINDOWS.length, "windows");

  for (const days of RELIABILITY_WINDOWS) {
    const matches = data.windows.filter((window) => window?.days === days);
    check(matches.length === 1, "window identity");
    const { horizons } = matches[0];
    check(Array.isArray(horizons) && horizons.length === RELIABILITY_HORIZONS.length, "horizons");
    for (const h of RELIABILITY_HORIZONS) {
      const rows = horizons.filter((row) => row?.horizonHours === h);
      check(rows.length === 1, "horizon identity");
      const row = rows[0];
      check(count(row.issued) && count(row.outcomes) && row.outcomes <= row.issued, "horizon counts");
      for (const task of ["regression", "classification"]) {
        check(Array.isArray(row[task]), task);
        row[task].forEach((group) => validateGroup(group, task, row.outcomes));
      }
    }
  }
  const drift = data.drift;
  check(drift && drift.windowDays === 30 && Array.isArray(drift.features), "drift");
  validateShift(drift.marketPrice);
  for (const feature of drift.features) {
    check(["forecast_input_price", "actual_lag_24h"].includes(feature?.feature), "feature");
    validateShift(feature);
  }
  check(Array.isArray(drift.byHorizon) && drift.byHorizon.length === RELIABILITY_HORIZONS.length,
    "performance comparisons");
  for (const h of RELIABILITY_HORIZONS) {
    const matches = drift.byHorizon.filter((row) => row?.horizonHours === h);
    check(matches.length === 1, "comparison horizon");
    for (const task of ["regression", "classification"]) {
      check(Array.isArray(matches[0][task]), "comparison group");
      for (const group of matches[0][task]) {
        check(group && text(group.model) && text(group.version), "comparison lineage");
        check(metric(task === "regression" ? group.maeChange : group.brierChange), "metric change");
        // Comparison groups use nested metrics rather than the window summary.
        for (const side of ["current", "previous"]) {
          check(group[side] && count(group[side].count) &&
            typeof group[side].sufficient === "boolean", "comparison support");
        }
      }
    }
  }
  check(drift.conceptDrift === "not_established" && drift.automaticPromotion === false,
    "review policy");
  return data;
}
