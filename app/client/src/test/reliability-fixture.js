import { RELIABILITY_WINDOWS, RELIABILITY_HORIZONS } from "../api/reliability-contract";

const emptyShift = {
  currentCount: 0, referenceCount: 0, sufficient: false, psi: null,
};

export function emptyReliabilityReport() {
  return {
    asOf: "2026-12-30T12:00:00Z", status: "awaiting_observations",
    minimumOutcomes: 168, minimumEvents: 20, recordedForecasts: 0,
    windows: RELIABILITY_WINDOWS.map((days) => ({
      days,
      horizons: RELIABILITY_HORIZONS.map((horizonHours) => ({
        horizonHours, issued: 0, outcomes: 0, regression: [], classification: [],
      })),
    })),
    drift: {
      windowDays: 30,
      features: ["forecast_input_price", "actual_lag_24h"].map((feature) =>
        ({ feature, ...emptyShift })),
      marketPrice: { ...emptyShift },
      byHorizon: RELIABILITY_HORIZONS.map((horizonHours) =>
        ({ horizonHours, regression: [], classification: [] })),
      conceptDrift: "not_established", automaticPromotion: false,
    },
  };
}

export function exampleReliabilityReport() {
  const report = emptyReliabilityReport();
  report.status = "observations_available";
  report.recordedForecasts = 5;
  for (const window of report.windows) {
    Object.assign(window.horizons[0], {
      issued: 5, outcomes: 3,
      regression: [{
        version: "r1", model: "ridge", kind: "model", count: 3, pending: 2,
        sufficient: false, mae: 20, rmse: 25, bias: -10,
      }],
    });
  }
  return report;
}
