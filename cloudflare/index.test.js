import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "./index.js";

const now = new Date("2027-01-02T00:15:00Z");

function environment(snapshot) {
  return {
    PUBLIC_API: {
      get: async () => snapshot,
    },
    ASSETS: {
      fetch: async () => new Response("WattWise"),
    },
  };
}

function request(path, method = "GET") {
  return new Request(`https://wattwise.test${path}`, { method });
}

test("missing snapshot returns 503", async () => {
  const response = await handleRequest(
    request("/api/v1/now"),
    environment(null),
    now,
  );

  assert.equal(response.status, 503);
});

test("expired snapshot cannot be served as current data", async () => {
  const snapshot = {
    publishedAt: "2027-01-01T20:00:00Z",
    responses: {},
  };

  const response = await handleRequest(
    request("/api/v1/health"),
    environment(snapshot),
    now,
  );

  assert.equal(response.status, 503);
});

test("private routes are inaccessible", async () => {
  const response = await handleRequest(
    request("/api/v1/private-analytics"),
    environment(null),
    now,
  );

  assert.equal(response.status, 404);
});

test("invalid outcome selections return 400", async () => {
  const response = await handleRequest(
    request("/api/v1/forecast-outcomes?horizon=2&days=30"),
    environment(null),
    now,
  );

  assert.equal(response.status, 400);
});

test("reliability data preserves the original report", async () => {
  const report = { windows: [], recordedForecasts: 10 };

  const response = await handleRequest(
    request("/api/v1/forecast-reliability"),
    environment({
      publishedAt: "2027-01-02T00:10:00Z",
      responses: {
        "/api/v1/forecast-reliability": report,
      },
    }),
    now,
  );

  assert.deepEqual(await response.json(), report);
});

test("public deployment does not retain analytics", async () => {
  const response = await handleRequest(
    request("/api/v1/analytics/events", "POST"),
    environment(null),
    now,
  );

  assert.equal(response.status, 204);
});

test("browser routes use static application assets", async () => {
  const response = await handleRequest(
    request("/learn"),
    environment(null),
    now,
  );

  assert.equal(await response.text(), "WattWise");
});

test("expired horizons cannot become the best time", async () => {
  const source = new Date("2027-01-01T23:00:00Z");

  const forecasts = [1, 3, 6, 12, 24].map(horizon => ({
    horizonHours: horizon,
    targetTimeUtc: new Date(
      source.getTime() + horizon * 3_600_000
    ).toISOString(),
    targetTimeLocal: "Alberta time",
    priceCents: horizon,
    recommendation: "acceptable",
    explanationKey: "acceptable_market_risk",
    forecastKind: "model_forecast",
  }));

  const response = await handleRequest(
    request("/api/v1/today"),
    environment({
      publishedAt: "2027-01-01T23:10:00Z",
      responses: {
        "/api/v1/today": {
          generatedAt: source.toISOString(),
          currentPriceSourceAtUtc: source.toISOString(),
          currentObservedAtUtc: source.toISOString(),
          currentPriceCents: 2,
          currentPriceKind: "forecast",
          forecasts,
        },
      },
    }),
    now,
  );

  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.stale, true);
  assert.equal(data.bestTime.horizonHours, 3);
  assert.equal(data.comparison, "unavailable");
  assert.equal(data.currentPriceCents, null);
  assert.equal(data.forecasts.length, 5);
});
