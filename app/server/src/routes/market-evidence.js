const express = require("express");
const { pool } = require("../db/pool");
const { dollarsPerMwhToCentsPerKwh: cents } = require("../utils/price");

const marketEvidenceRouter = express.Router();

/** Retrieve finalized prices and a comparable historical market reference. */
marketEvidenceRouter.get("/market-history", async (req, res, next) => {
  try {
    const asOf = new Date();
    const params = [asOf.toISOString()];

    const [history, reference] = await Promise.all([
      pool.query(`
        SELECT datetime_utc, actual_price
        FROM hourly_prices
        WHERE datetime_utc >= date_trunc('hour', $1::timestamptz)
          - interval '24 hours'
          AND datetime_utc < date_trunc('hour', $1::timestamptz)
          AND actual_price IS NOT NULL
        ORDER BY datetime_utc
      `, params),
      pool.query(`
        SELECT COUNT(*)::integer AS samples,
          percentile_cont(0.5) WITHIN GROUP (
            ORDER BY actual_price
          ) AS median_price
        FROM hourly_prices
        WHERE datetime_utc >= date_trunc('hour', $1::timestamptz)
          - interval '30 days'
          AND datetime_utc < date_trunc('hour', $1::timestamptz)
          AND actual_price IS NOT NULL
          AND EXTRACT(HOUR FROM datetime_utc AT TIME ZONE 'America/Edmonton')
            = EXTRACT(HOUR FROM $1::timestamptz AT TIME ZONE 'America/Edmonton')
      `, params),
    ]);

    const baseline = reference.rows[0];

    res.json({
      asOf: asOf.toISOString(),
      observations: history.rows.map((row) => ({
        timestamp: new Date(row.datetime_utc).toISOString(),
        priceCents: cents(row.actual_price),
      })),
      reference: {
        days: 30,
        samples: baseline.samples,
        medianCents: baseline.samples >= 14 && baseline.median_price !== null
          ? cents(baseline.median_price)
          : null,
      },
    });
  } catch (error) {
    next(error);
  }
});

/** Return prospective model forecasts with finalized matching outcomes. */
marketEvidenceRouter.get("/forecast-outcomes", async (req, res, next) => {
  const horizon = Number(req.query.horizon ?? 1);
  const days = Number(req.query.days ?? 30);

  if (![1, 3, 6, 12, 24].includes(horizon) || ![7, 30, 90].includes(days)) {
    return res.status(400).json({
      error: {
        code: "INVALID_SELECTION",
        message: "Invalid horizon or reporting period.",
      },
    });
  }

  try {
    const result = await pool.query(`
      SELECT f.target_time_utc, f.issued_at, f.predicted_price,
        p.actual_price, f.regression_version
      FROM forecast_observations f
      JOIN hourly_prices p ON p.datetime_utc = f.target_time_utc
      WHERE f.horizon_hours = $1
        AND f.issued_at >= NOW() - $2::integer * interval '1 day'
        AND f.issued_at < f.target_time_utc
        AND f.target_time_utc <= NOW()
        AND f.regression_kind = 'model'
        AND p.actual_price IS NOT NULL
      ORDER BY f.target_time_utc DESC
      LIMIT 30
    `, [horizon, days]);

    res.json({
      horizon,
      days,
      observations: result.rows.map((row) => ({
        timestamp: new Date(row.target_time_utc).toISOString(),
        predictedCents: cents(row.predicted_price),
        actualCents: cents(row.actual_price),
        version: row.regression_version,
      })),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = { marketEvidenceRouter };
