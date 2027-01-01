// Metrics are descriptive: thresholds for promotion or intervention belong
// to the existing reviewed lifecycle, not to this read-only report.
const HORIZONS = [1, 3, 6, 12, 24];
const DAY_MS = 86_400_000;
const MIN_OUTCOMES = 168;
const MIN_EVENTS = 20;
const finite = Number.isFinite;
const average = (values) => values.length
  ? values.reduce((sum, value) => sum + value, 0) / values.length
  : null;
const ratio = (a, b) => b ? a / b : null;

function regression(rows) {
  const errors = rows.filter((r) => finite(r.actual_price))
    .map((r) => r.predicted_price - r.actual_price);
  const count = errors.length;
  return {
    count,
    pending: rows.length - count,
    sufficient: count >= MIN_OUTCOMES,
    mae: average(errors.map(Math.abs)),
    rmse: count ? Math.sqrt(average(errors.map((e) => e ** 2))) : null,
    bias: average(errors),
  };
}

function classification(rows, kind) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  const brier = [];
  for (const row of rows) {
    if (!finite(row.actual_price) || !finite(row.spike_threshold)) continue;
    const actual = row.actual_price > row.spike_threshold;
    if (actual && row.spike_prediction) tp++;
    else if (!actual && row.spike_prediction) fp++;
    else if (actual) fn++;
    else tn++;
    if (kind === "model_probability") {
      brier.push((row.spike_probability - Number(actual)) ** 2);
    }
  }
  const count = tp + fp + tn + fn;
  return {
    count, pending: rows.length - count, events: tp + fn,
    sufficient: count >= MIN_OUTCOMES && tp + fn >= MIN_EVENTS && tn + fp >= MIN_EVENTS,
    precision: ratio(tp, tp + fp), recall: ratio(tp, tp + fn),
    f1: ratio(2 * tp, 2 * tp + fp + fn),
    brier: average(brier), tp, fp, tn, fn,
  };
}

// Compare fixed reference quantile bins with additive smoothing. The
// reference determines bin edges; ties are collapsed and constants retained.
function populationShift(reference, current) {
  const result = {
    referenceCount: reference.length, currentCount: current.length,
    referenceMean: average(reference), currentMean: average(current), psi: null,
    sufficient: reference.length >= MIN_OUTCOMES && current.length >= MIN_OUTCOMES,
  };
  if (!result.sufficient) return result;
  const sorted = [...reference].sort((a, b) => a - b);
  const edges = [...new Set(Array.from({ length: 9 }, (_, i) =>
    sorted[Math.floor((i + 1) * (sorted.length - 1) / 10)]))];
  const distribution = (values) => {
    const constant = sorted[0] === sorted[sorted.length - 1];
    const counts = Array(constant ? 3 : edges.length + 1).fill(0.5);
    for (const value of values) {
      if (constant) {
        counts[value < sorted[0] ? 0 : value === sorted[0] ? 1 : 2]++;
      } else {
        const index = edges.findIndex((edge) => value <= edge);
        counts[index < 0 ? edges.length : index]++;
      }
    }
    const total = values.length + counts.length * 0.5;
    return counts.map((count) => count / total);
  };
  const base = distribution(reference);
  const recent = distribution(current);
  result.psi = base.reduce((sum, p, i) => sum
    + (recent[i] - p) * Math.log(recent[i] / p), 0);
  return result;
}

function timeWindow(rows, start, end, field) {
  return rows.filter((r) => {
    const time = Date.parse(r[field]);
    return time > start && time <= end;
  });
}

function groupModels(rows, task) {
  const groups = new Map();
  for (const row of rows) {
    const version = row[task + "_version"];
    const model = row[task + "_model"];
    const kind = row[task + "_kind"];
    // Missing or unidentified versions must not silently join a known lineage.
    if (!version || !model || !kind) continue;
    const threshold = task === "classification" ? row.spike_threshold : null;
    const decisionThreshold = task === "classification" ? row.decision_threshold : null;
    const key = JSON.stringify([version, model, kind, threshold, decisionThreshold]);
    if (!groups.has(key)) groups.set(key, { version, model, kind, threshold, decisionThreshold, rows: [] });
    groups.get(key).rows.push(row);
  }
  return groups;
}

function compareModels(recent, reference, task) {
  const currentGroups = groupModels(recent, task);
  const priorGroups = groupModels(reference, task);
  return [...currentGroups.entries()].map(([key, group]) => {
    const measure = task === "regression" ? regression : (rows) => classification(rows, group.kind);
    const current = measure(group.rows);
    const previous = measure(priorGroups.get(key)?.rows || []);
    return {
      version: group.version, model: group.model, kind: group.kind,
      spikeThreshold: group.threshold, decisionThreshold: group.decisionThreshold,
      current, previous,
      maeChange: task === "regression" && current.sufficient && previous.sufficient
        ? current.mae - previous.mae : null,
      brierChange: task === "classification" && current.sufficient && previous.sufficient
        && current.brier !== null && previous.brier !== null
        ? current.brier - previous.brier : null,
    };
  });
}

function distinctSourceRows(rows) {
  const seen = new Set();
  return [...rows].sort((a, b) => Date.parse(a.issued_at) - Date.parse(b.issued_at))
    .filter((r) => {
      const key = Date.parse(r.source_time_utc);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function buildReliabilityReport({ as_of, observations, market }) {
  const end = new Date(as_of).getTime();
  const current = timeWindow(observations, end - 30 * DAY_MS, end, "issued_at");
  const previous = timeWindow(observations, end - 60 * DAY_MS, end - 30 * DAY_MS, "issued_at");
  const sources = distinctSourceRows(observations);
  const features = ["forecast_input_price", "actual_lag_24h"].map((feature) => ({
    feature,
    ...populationShift(
      timeWindow(sources, end - 60 * DAY_MS, end - 30 * DAY_MS, "issued_at")
        .map((r) => r[feature]).filter(finite),
      timeWindow(sources, end - 30 * DAY_MS, end, "issued_at")
        .map((r) => r[feature]).filter(finite),
    ),
  }));
  const marketShift = populationShift(
    timeWindow(market, end - 60 * DAY_MS, end - 30 * DAY_MS, "time").map((r) => r.price).filter(finite),
    timeWindow(market, end - 30 * DAY_MS, end, "time").map((r) => r.price).filter(finite),
  );
  return {
    asOf: new Date(end).toISOString(),
    status: observations.length ? "observations_available" : "awaiting_observations",
    minimumOutcomes: MIN_OUTCOMES, minimumEvents: MIN_EVENTS,
    recordedForecasts: observations.length,
    windows: [7, 30, 90].map((days) => {
      const rows = timeWindow(observations, end - days * DAY_MS, end, "issued_at");
      return {
        days,
        horizons: HORIZONS.map((horizonHours) => {
          const subset = rows.filter((r) => r.horizon_hours === horizonHours);
          const summary = (task) => [...groupModels(subset, task).values()].map((g) => ({
            version: g.version, model: g.model, kind: g.kind,
            spikeThreshold: g.threshold, decisionThreshold: g.decisionThreshold,
            ...(task === "regression" ? regression(g.rows) : classification(g.rows, g.kind)),
          }));
          return {
            horizonHours, issued: subset.length,
            outcomes: subset.filter((r) => finite(r.actual_price)).length,
            regression: summary("regression"), classification: summary("classification"),
          };
        }),
      };
    }),
    drift: {
      windowDays: 30, features, marketPrice: marketShift,
      byHorizon: HORIZONS.map((horizonHours) => ({
        horizonHours,
        regression: compareModels(current.filter((r) => r.horizon_hours === horizonHours),
          previous.filter((r) => r.horizon_hours === horizonHours), "regression"),
        classification: compareModels(current.filter((r) => r.horizon_hours === horizonHours),
          previous.filter((r) => r.horizon_hours === horizonHours), "classification"),
      })),
      conceptDrift: "not_established",
      automaticPromotion: false,
    },
  };
}

module.exports = { buildReliabilityReport, populationShift };
