import freshness from "../app/server/src/utils/freshness.js";
import selection from "../app/server/src/domain/today-selection.js";
import forecastTime from "../app/server/src/utils/forecast-time.js";

const HOUR = 3_600_000;
const MAX_SNAPSHOT_AGE = 2 * HOUR;

const HORIZONS = [1, 3, 6, 12, 24];
const PERIODS = [7, 30, 90];

const PUBLIC_ROUTES = new Set([
  "/api/v1/health",
  "/api/v1/now",
  "/api/v1/today",
  "/api/v1/market-history",
  "/api/v1/forecast-reliability",
]);

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function error(code, message, status) {
  return json({ error: { code, message } }, status);
}

// Keep the original model values while recalculating time eligibility.
function prepareToday(data, now) {
  const currentHour = Math.floor(now.getTime() / HOUR) * HOUR;

  const forecasts = data.forecasts.map((point) => ({
    ...point,
    temporalWordingKey: forecastTime.getTemporalWordingKey(
      point.targetTimeUtc,
      now,
    ),
  }));

  const future = selection.getFutureForecasts(forecasts, now);
  const best = selection.selectBestTime(future);

  const currentPriceAvailable =
    data.currentPriceSourceAtUtc &&
    Date.parse(data.currentPriceSourceAtUtc) >= currentHour;

  const currentPrice = currentPriceAvailable
    ? data.currentPriceCents
    : null;

  const age = freshness.getPredictionFreshness(
    data.generatedAt,
    now,
  );

  return {
    ...data,
    ...age,
    stale: age.stale ||
      Date.parse(data.generatedAt) < currentHour,
    forecasts,
    currentPriceCents: currentPrice,
    currentPriceKind: currentPriceAvailable
      ? data.currentPriceKind : null,
    currentPriceSourceAtUtc: currentPriceAvailable
      ? data.currentPriceSourceAtUtc : null,
    currentObservedAtUtc: currentPriceAvailable
      ? data.currentObservedAtUtc : null,
    futureForecastStatus:
      selection.classifyFutureForecastStatus(future, best),
    ...selection.compareForecastWithObservedPrice(
      best,
      currentPrice,
    ),
    bestTime: best ? {
      horizonHours: best.horizonHours,
      targetTimeUtc: best.targetTimeUtc,
      targetTimeLocal: best.targetTimeLocal,
      priceCents: best.priceCents,
      recommendation: best.recommendation,
    } : null,
  };
}

export async function handleRequest(
  request,
  env,
  now = new Date(),
) {
  const url = new URL(request.url);

  if (!url.pathname.startsWith("/api/")) {
    return env.ASSETS.fetch(request);
  }

  // Public deployment does not retain visitor analytics.
  if (
    url.pathname === "/api/v1/analytics/events" &&
    request.method === "POST"
  ) {
    return new Response(null, { status: 204 });
  }

  if (request.method !== "GET") {
    return error("METHOD_NOT_ALLOWED", "GET required.", 405);
  }

  let key = url.pathname;

  if (key === "/api/v1/forecast-outcomes") {
    const horizon = Number(url.searchParams.get("horizon") ?? 1);
    const days = Number(url.searchParams.get("days") ?? 30);

    if (!HORIZONS.includes(horizon) || !PERIODS.includes(days)) {
      return error("INVALID_SELECTION", "Invalid selection.", 400);
    }

    key += `?horizon=${horizon}&days=${days}`;

  } else if (!PUBLIC_ROUTES.has(key)) {
    return error("NOT_FOUND", "Resource not found.", 404);
  }

  try {
    const snapshot = await env.PUBLIC_API.get("current", "json");

    const age = snapshot
      ? now.getTime() - Date.parse(snapshot.publishedAt)
      : Infinity;

    if (!Number.isFinite(age) || age < 0 || age > MAX_SNAPSHOT_AGE) {
      return error(
        "DATA_UNAVAILABLE",
        "Waiting for an updated market report.",
        503,
      );
    }

    const data = snapshot.responses[key];

    if (!data) {
      return error("DATA_UNAVAILABLE", "Report unavailable.", 503);
    }

    if (key === "/api/v1/today") {
      return json(prepareToday(data, now));
    }

    if (key === "/api/v1/now") {
      const status = freshness.getObservedPriceFreshness(
        data.price.sourceAtUtc,
        now,
      );

      return json({
        ...data,
        ...status,
        stale: status.stale ||
          Date.parse(data.price.sourceAtUtc) <
          Math.floor(now.getTime() / HOUR) * HOUR,
      });
    }

    if (key === "/api/v1/health") {
      return json({
        ...data,
        snapshotAt: snapshot.publishedAt,
      });
    }

    return json(data);

  } catch {
    return error(
      "DATA_UNAVAILABLE",
      "Market information is temporarily unavailable.",
      503,
    );
  }
}

export default {
  fetch: (request, env) => handleRequest(request, env),
};
