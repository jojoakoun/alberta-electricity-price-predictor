import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";

process.env.NODE_ENV = "production";
process.env.ANALYTICS_PRIVATE_KEY = randomBytes(32).toString("hex");

const require = createRequire(import.meta.url);

const { createApp } = require("../app/server/src/app.js");
const { pool } = require("../app/server/src/db/pool.js");

const horizons = [1, 3, 6, 12, 24];
const periods = [7, 30, 90];

const routes = [
  "/api/v1/health",
  "/api/v1/now",
  "/api/v1/today",
  "/api/v1/market-history",
  "/api/v1/forecast-reliability",
];

for (const horizon of horizons) {
  for (const days of periods) {
    routes.push(
      `/api/v1/forecast-outcomes?horizon=${horizon}&days=${days}`
    );
  }
}

const app = createApp({ enableRequestLogging: false });

const server = await new Promise((resolve, reject) => {
  const instance = app.listen(0, "127.0.0.1", () => {
    resolve(instance);
  });
  instance.on("error", reject);
});

try {
  const port = server.address().port;
  const responses = {};

  // Reuse the existing Express API instead of duplicating its calculations.
  for (const route of routes) {
    const response = await fetch(
      `http://127.0.0.1:${port}${route}`,
      { signal: AbortSignal.timeout(30_000) },
    );

    if (!response.ok) {
      throw new Error(`API validation failed: ${route}`);
    }

    responses[route] = await response.json();
    console.log(`PASS: ${route}`);
  }

  const health = responses["/api/v1/health"];
  const today = responses["/api/v1/today"];
  const now = responses["/api/v1/now"];
  const history = responses["/api/v1/market-history"];
  const reliability = responses["/api/v1/forecast-reliability"];

  if (!health.dbOk || !Number.isFinite(now.price.value)) {
    throw new Error("Market data unavailable.");
  }

  if (
    !Array.isArray(today.forecasts) ||
    JSON.stringify(today.forecasts.map(f => f.horizonHours)) !==
      JSON.stringify(horizons)
  ) {
    throw new Error("Incomplete forecast set.");
  }

  const sourceAge = Date.now() - Date.parse(today.generatedAt);

  if (
    !Number.isFinite(sourceAge) ||
    sourceAge < 0 ||
    sourceAge > 150 * 60_000
  ) {
    throw new Error("Forecast source is too old.");
  }

  if (!history.observations.length || reliability.windows.length !== 3) {
    throw new Error("Historical or reliability evidence unavailable.");
  }

  const snapshot = JSON.stringify({
    publishedAt: new Date().toISOString(),
    responses,
  });

  const endpoint =
    `https://api.cloudflare.com/client/v4/accounts/` +
    `${process.env.CF_ACCOUNT_ID}/storage/kv/namespaces/` +
    `${process.env.CF_PUBLIC_KV_ID}/values/current`;

  const published = await fetch(endpoint, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${process.env.CF_API_TOKEN}`,
      "Content-Type": "application/octet-stream",
    },
    body: snapshot,
    signal: AbortSignal.timeout(60_000),
  });

  if (!published.ok || !(await published.json()).success) {
    throw new Error("Cloudflare publication failed.");
  }

  console.log(`PUBLIC_API_RESPONSES=${routes.length}`);
  console.log("PUBLIC_SNAPSHOT=PASS");

} finally {
  await new Promise(resolve => server.close(resolve));
  await pool.end();
}
