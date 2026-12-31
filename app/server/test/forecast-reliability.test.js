const assert = require("node:assert/strict");
const { buildReliabilityReport, populationShift } = require("../src/domain/forecast-reliability");

const now = Date.parse("2026-12-30T12:00:00Z");
const as_of = new Date(now).toISOString();
const hoursAgo = (n) => new Date(now - n * 3_600_000).toISOString();

function observation(overrides = {}) {
  return {
    source_time_utc: hoursAgo(5), issued_at: hoursAgo(4), target_time_utc: hoursAgo(2),
    horizon_hours: 3, predicted_price: 50, actual_price: 40,
    spike_probability: 0.2, spike_prediction: false, spike_threshold: 100,
    decision_threshold: 0.5, regression_version: "r1", classification_version: "c1",
    regression_model: "ridge", classification_model: "logistic",
    regression_kind: "model", classification_kind: "model_probability",
    forecast_input_price: 45, actual_lag_24h: 40, ...overrides,
  };
}

function report(observations, market = []) {
  return buildReliabilityReport({ as_of, observations, market });
}

test("empty ledger has no fabricated metrics", () => {
  const result = report([]);
  assert.equal(result.status, "awaiting_observations");
  assert.equal(result.windows[0].horizons.length, 5);
  assert.deepEqual(result.windows[0].horizons[1].regression, []);
  assert.equal(result.drift.marketPrice.psi, null);
  assert.equal(result.drift.conceptDrift, "not_established");
});

test("separates model versions and does not count missing outcomes", () => {
  const result = report([
    observation(),
    observation({ actual_price: null }),
    observation({ actual_price: 150, predicted_price: 130, regression_version: "r2" }),
    observation({ regression_version: null, classification_version: null }),
  ]);
  const horizon = result.windows[0].horizons[1];
  assert.equal(horizon.issued, 4);
  assert.equal(horizon.outcomes, 3);
  assert.equal(horizon.regression.length, 2);
  const r1 = horizon.regression.find((r) => r.version === "r1");
  assert.equal(r1.mae, 10);
  assert.equal(r1.rmse, 10);
  assert.equal(r1.bias, 10);
  assert.equal(r1.pending, 1);
  assert.equal(r1.sufficient, false);
  const c1 = horizon.classification[0];
  assert.equal(c1.fn, 1);
  assert.equal(c1.tn, 1);
  assert.equal(c1.recall, 0);
  assert.equal(c1.precision, null);
  assert.ok(Math.abs(c1.brier - 0.34) < 1e-12);
});

test("rule references do not receive probability calibration metrics", () => {
  const result = report([observation({ classification_kind: "rule_reference" })]);
  assert.equal(result.windows[0].horizons[1].classification[0].brier, null);
});

test("drift requires support and detects shifts in both directions", () => {
  const base = Array(200).fill(50);
  assert.equal(populationShift(base, base).psi, 0);
  for (const value of [10, 100]) {
    assert.ok(populationShift(base, Array(200).fill(value)).psi > 0);
  }
  assert.equal(populationShift(base, [50]).psi, null);
});

test("performance comparison uses the same model lineage and separate time windows", () => {
  const current = Array.from({ length: 200 }, (_, i) => observation({
    issued_at: hoursAgo(i + 2), source_time_utc: hoursAgo(i + 3),
    predicted_price: 50, actual_price: 40,
  }));
  const prior = Array.from({ length: 200 }, (_, i) => observation({
    issued_at: hoursAgo(730 + i), source_time_utc: hoursAgo(731 + i),
    predicted_price: 45, actual_price: 40,
  }));
  const result = report([...current, ...prior]);
  const comparison = result.drift.byHorizon[1].regression[0];
  assert.equal(comparison.maeChange, 5);
  assert.equal(comparison.current.count, 200);
  assert.equal(comparison.previous.count, 200);
  assert.equal(result.drift.byHorizon[1].classification[0].brierChange, null);
  assert.equal(result.drift.automaticPromotion, false);
});

test("feature distribution counts each source hour once across horizons", () => {
  const result = report([observation(), observation({ horizon_hours: 6 })]);
  assert.equal(result.drift.features[0].currentCount, 1);
});
